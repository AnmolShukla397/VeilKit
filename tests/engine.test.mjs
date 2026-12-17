import test from "node:test";
import assert from "node:assert/strict";
import { sanitize, parseHAR, sample, csv } from "../lib/engine.mjs";
test("strict copy removes synthetic secrets, hosts, paths, identities and absolute dates", () => {
  const r = sanitize(sample()),
    out = JSON.stringify(r.har);
  for (const canary of [
    "SYNTHETIC",
    "shop.example",
    "api.example",
    "demo@example.org",
    "DEMO-PERSON",
    "192.0.2.1",
    "2026-12",
    "Synthetic browser",
  ])
    assert(!out.includes(canary), canary);
  assert.equal(r.counts.headers, 12);
  assert.equal(r.counts.requestBodies, 1);
  assert.equal(r.entries, 4);
});
test("origins preserve correlation without preserving actual origin strings", () => {
  const r = sanitize(sample()).har.log.entries;
  assert.equal(new URL(r[0].request.url).host, new URL(r[2].request.url).host);
  assert.notEqual(
    new URL(r[0].request.url).host,
    new URL(r[1].request.url).host,
  );
});
test("relative times, durations, status and known body bytes survive", () => {
  const r = sanitize(sample());
  assert.equal(
    r.har.log.entries[0].startedDateTime,
    "2000-01-01T00:00:00.000Z",
  );
  assert.equal(
    r.har.log.entries[3].startedDateTime,
    "2000-01-01T00:00:03.000Z",
  );
  assert.equal(r.durationMs, 3040);
  assert.equal(r.errors, 1);
  assert.equal(r.knownBodyBytes, 2220);
});
test("allowlist is idempotent and leaves source untouched", () => {
  const s = sample(),
    before = JSON.stringify(s),
    r = sanitize(s);
  assert.deepEqual(sanitize(r.har).har, r.har);
  assert.equal(JSON.stringify(s), before);
});
test("unknown nested fields, creator fields and vendor extensions cannot escape", () => {
  const s = sample();
  s.log["__proto_private"] = "CANARY";
  s.log.entries[0].request["constructor"] = { secret: "CANARY" };
  s.log.entries[0].response.content._raw = "CANARY";
  s.log.entries[0].cache = { secret: "CANARY" };
  assert(!JSON.stringify(sanitize(s).har).includes("CANARY"));
});
test("unsupported MIME and method values are never copied verbatim", () => {
  const s = sample();
  s.log.entries[0].request.method = "SECRET_METHOD";
  s.log.entries[0].response.content.mimeType = "private/PERSON_ID";
  const out = JSON.stringify(sanitize(s).har);
  assert(!out.includes("SECRET_METHOD"));
  assert(!out.includes("PERSON_ID"));
});
test("bad JSON, too many entries, malformed URL and invalid phases reject", () => {
  assert.throws(() => parseHAR("{"));
  assert.throws(() => sanitize({ log: { entries: [] } }));
  for (const mutate of [
    (s) => (s.log.entries[0].request.url = "no url"),
    (s) => (s.log.entries[0].timings.send = -0.5),
    (s) => (s.log.entries[0].time = NaN),
    (s) => (s.log.entries[0].response.status = 700),
    (s) => (s.log.entries[0].time = 900),
    (s) => (s.log.entries[0].startedDateTime = "tomorrow"),
    (s) => (s.log.entries[0].startedDateTime = "2026-02-30T00:00:00Z"),
  ]) {
    const s = sample();
    mutate(s);
    assert.throws(() => sanitize(s));
  }
});
test("unknown sizes remain unknown and CSV contains only metadata", () => {
  const s = sample();
  delete s.log.entries[0].response.bodySize;
  const r = sanitize(s);
  assert.equal(r.unknownBodySizes, 1);
  assert.equal(r.har.log.entries[0].response.bodySize, -1);
  assert(!csv(r).includes("SYNTHETIC"));
});
test("non-array cookie lookalikes cannot inject text into audit counts", () => {
  const s = sample();
  s.log.entries[0].request.cookies = { length: "CANARY" };
  assert(!JSON.stringify(sanitize(s)).includes("CANARY"));
});
test("SSL is not counted twice in total duration", () => {
  const s = sample();
  s.log.entries[0].timings = {
    send: 5,
    connect: 20,
    ssl: 10,
    wait: 95,
    receive: 5,
  };
  assert.equal(sanitize(s).har.log.entries[0].time, 125);
});
test("CSV keeps relative start times and unknown byte-size context", () => {
  const r = sanitize(sample()),
    lines = csv(r).split("\r\n");
  assert(lines[0].includes("relative_start_ms"));
  assert.equal(lines[2].split(",")[3], "1000");
});
