#!/usr/bin/env node

// cli.mjs
import { readFile } from "node:fs/promises";

// lib/engine.mjs
var fail = (m) => {
  throw Error(m);
};
var finite = (v, label, min = 0, max = 864e5) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : fail("Invalid " + label + ".");
var methods = /* @__PURE__ */ new Set([
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
  "CONNECT",
  "TRACE"
]);
var types = /* @__PURE__ */ new Set([
  "application/json",
  "application/javascript",
  "application/octet-stream",
  "application/pdf",
  "application/xml",
  "text/html",
  "text/plain",
  "text/css",
  "text/javascript",
  "text/xml",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "font/woff2",
  "audio/mpeg",
  "video/mp4"
]);
var versions = /* @__PURE__ */ new Set([
  "HTTP/1.0",
  "HTTP/1.1",
  "HTTP/2.0",
  "HTTP/3.0",
  "h2",
  "h3"
]);
function sanitize(value) {
  const entries = value?.log?.entries;
  if (!Array.isArray(entries) || !entries.length || entries.length > 250)
    fail("Use a HAR with 1\u2013250 entries.");
  const source = entries.map((e, i) => {
    if (!e?.request || !e?.response || typeof e.request.url !== "string" || e.request.url.length > 2e4)
      fail("Every entry needs a request URL and response.");
    const t = Date.parse(e.startedDateTime);
    const parts = typeof e.startedDateTime === "string" && e.startedDateTime.match(
      /^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/i
    );
    const calendar = /* @__PURE__ */ new Date(0);
    if (parts)
      calendar.setUTCFullYear(
        Number(parts[1]),
        Number(parts[2]) - 1,
        Number(parts[3])
      );
    if (!Number.isFinite(t) || !parts || calendar.getUTCFullYear() !== Number(parts[1]) || calendar.getUTCMonth() !== Number(parts[2]) - 1 || calendar.getUTCDate() !== Number(parts[3]))
      fail(
        "Every entry needs a valid ISO timestamp with seconds and a timezone."
      );
    let url;
    try {
      url = new URL(e.request.url);
    } catch {
      fail("Invalid request URL.");
    }
    return { e, t, url, i };
  }).sort((a, b) => a.t - b.t || a.i - b.i);
  const start = source[0].t, hosts = /* @__PURE__ */ new Map(), audit = [], counts = {
    urls: source.length,
    headers: 0,
    cookies: 0,
    queryValues: 0,
    requestBodies: 0,
    responseBodies: 0,
    extensions: 0
  };
  const clean = source.map(({ e, t, url }, index) => {
    if (t - start > 7 * 864e5) fail("Capture span limit: seven days.");
    const origin = ["http:", "https:"].includes(url.protocol) ? url.origin : "non-http";
    if (!hosts.has(origin)) hosts.set(origin, hosts.size + 1);
    const removedHeaders = (Array.isArray(e.request.headers) ? e.request.headers.length : 0) + (Array.isArray(e.response.headers) ? e.response.headers.length : 0), removedCookies = (Array.isArray(e.request.cookies) ? e.request.cookies.length : 0) + (Array.isArray(e.response.cookies) ? e.response.cookies.length : 0), queries = Math.max(
      Array.isArray(e.request.queryString) ? e.request.queryString.length : 0,
      [...url.searchParams].length
    );
    counts.headers += removedHeaders;
    counts.cookies += removedCookies;
    counts.queryValues += queries;
    counts.requestBodies += e.request.postData ? 1 : 0;
    counts.responseBodies += e.response.content?.text ? 1 : 0;
    counts.extensions += Object.keys(e).filter((k) => k.startsWith("_")).length;
    const duration = finite(e.time, "entry duration"), timings = {};
    for (const k of [
      "blocked",
      "dns",
      "connect",
      "send",
      "wait",
      "receive",
      "ssl"
    ])
      timings[k] = e.timings?.[k] == null ? ["send", "wait", "receive"].includes(k) ? 0 : -1 : finite(e.timings[k], "timing", -1);
    if (Object.values(timings).some((v) => v < 0 && v !== -1))
      fail("Unknown timing phases must use -1.");
    const total = [
      "blocked",
      "dns",
      "connect",
      "send",
      "wait",
      "receive"
    ].reduce((s, k) => s + Math.max(0, timings[k]), 0);
    if (Math.abs(total - duration) > Math.max(1, duration * 0.02))
      fail("Entry time must match its timing phases within 2% or 1 ms.");
    const status = finite(e.response.status, "HTTP status", 0, 599);
    if (!Number.isInteger(status)) fail("HTTP status must be an integer.");
    const size = e.response.content?.size == null ? -1 : finite(e.response.content.size, "content size", -1, 1e9), bodySize = e.response.bodySize == null ? -1 : finite(e.response.bodySize, "response size", -1, 1e9);
    if (!Number.isInteger(size) || !Number.isInteger(bodySize))
      fail("Byte sizes must be integers.");
    const mime = String(e.response.content?.mimeType || "").split(";")[0].trim().toLowerCase();
    const item = {
      startedDateTime: new Date(Date.UTC(2e3, 0, 1) + t - start).toISOString(),
      time: duration,
      request: {
        method: methods.has(e.request.method) ? e.request.method : "OTHER",
        url: `https://host-${hosts.get(origin)}.invalid/request/${String(index + 1).padStart(3, "0")}`,
        httpVersion: versions.has(e.request.httpVersion) ? e.request.httpVersion : "",
        headers: [],
        queryString: [],
        cookies: [],
        headersSize: -1,
        bodySize: -1
      },
      response: {
        status,
        statusText: "",
        httpVersion: versions.has(e.response.httpVersion) ? e.response.httpVersion : "",
        headers: [],
        cookies: [],
        content: {
          size,
          mimeType: types.has(mime) ? mime : "application/octet-stream"
        },
        redirectURL: "",
        headersSize: -1,
        bodySize
      },
      cache: {},
      timings
    };
    audit.push({
      entry: index + 1,
      method: item.request.method,
      status,
      url: item.request.url,
      time: duration,
      removedHeaders,
      removedCookies,
      removedQueries: queries,
      requestBodyRemoved: !!e.request.postData,
      responseBodyRemoved: !!e.response.content?.text
    });
    return item;
  });
  const har = {
    log: {
      version: "1.2",
      creator: { name: "VeilKit", version: "1.0" },
      pages: [],
      entries: clean
    }
  };
  return {
    har,
    audit,
    counts,
    entries: clean.length,
    origins: hosts.size,
    durationMs: Math.max(
      ...clean.map(
        (e) => Date.parse(e.startedDateTime) - Date.UTC(2e3, 0, 1) + e.time
      )
    ),
    errors: clean.filter((e) => e.response.status >= 400).length,
    knownBodyBytes: clean.reduce(
      (s, e) => s + Math.max(0, e.response.bodySize),
      0
    ),
    unknownBodySizes: clean.filter((e) => e.response.bodySize < 0).length,
    policy: "Strict metadata copy: original origins/paths, query values, fragments, headers, cookies, bodies, page metadata, absolute dates, IP addresses and vendor fields are discarded. Timing, status and sizes remain potentially identifying metadata."
  };
}
function csv(r) {
  return [
    "entry,method,status,relative_start_ms,duration_ms,response_body_bytes,metadata_url",
    ...r.audit.map(
      (a) => [
        a.entry,
        a.method,
        a.status,
        Date.parse(r.har.log.entries[a.entry - 1].startedDateTime) - Date.UTC(2e3, 0, 1),
        a.time,
        r.har.log.entries[a.entry - 1].response.bodySize,
        a.url
      ].join(",")
    )
  ].join("\r\n");
}

// cli.mjs
var [file, format = "json", mode = "dev"] = process.argv.slice(2);
if (!file || file === "--help") {
  console.log("Usage: node dist/cli.mjs input.json [json|csv|har]");
  process.exit(file ? 0 : 2);
}
try {
  if (!"json|csv|har".split("|").includes(format))
    throw Error("Unsupported output format.");
  const raw = await readFile(file, "utf8");
  if (new TextEncoder().encode(raw).length > 2e6)
    throw Error("Input file limit exceeded.");
  const parsed = JSON.parse(raw), input = parsed.input?.har || parsed.har || parsed, report = sanitize(input);
  let output = JSON.stringify(report.har, null, 2) + "\n";
  if (format === "csv") output = csv(report);
  process.stdout.write(output);
} catch (e) {
  console.error("veilkit: " + e.message);
  process.exitCode = 1;
}
