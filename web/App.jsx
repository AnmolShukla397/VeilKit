import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Root, Field, Dialog, Empty, Footer, num } from "./Kit.jsx";
import { Brand, download } from "./UI.jsx";
import { AccountBar, DeleteDialog, NoteDialog, fileText } from "./Common.jsx";
import { sanitize, parseHAR, sample, csv } from "../lib/engine.mjs";
import "./base.css";
import "./common.css";
import "./style.css";
const config = {
  id: "veilkit",
  name: "VeilKit",
  tagline: "Keep the timing. Drop the payload.",
  saved: "Metadata copy saved.",
  signupTitle: "A quieter way to share.",
  loginTitle: "Back to your clean copies.",
  source:
    "https://developer.chrome.com/docs/devtools/network/reference/#save-as-har",
  privacyNote:
    "The normal upload workflow parses the original HAR in your browser and sends only the rebuilt metadata copy when you choose Save. Do not put secrets in titles or review notes.",
  dataNote:
    "A strict, lossy metadata-only HAR transformation, not an anonymity or security certification. Timing, method, status and size can still identify activity. No request URL is fetched. Original URLs, headers, bodies, absolute dates, IPs and custom fields are discarded.",
};
function Specimen({ clean }) {
  const r = sanitize(sample());
  return (
    <div className={"har-specimen " + (clean ? "is-clean" : "")} data-ui>
      <div className="specimen-heading">
        <span>Capture 01 / synthetic example</span>
        <b>{clean ? "Metadata copy" : "Original fields"}</b>
      </div>
      {[
        [
          "Request URL",
          "https://shop.example/orders?email=demo@example.org",
          r.har.log.entries[0].request.url,
        ],
        ["Authorization", "Bearer SYNTHETIC_TOKEN", "Removed"],
        ["Response body", '{"customer":"SYNTHETIC_PERSON"}', "Removed"],
        ["Date", "2026-12-01T09:00:00.000Z", "2000-01-01T00:00:00.000Z"],
      ].map(([label, a, b]) => (
        <div className="specimen-row" key={label}>
          <span>{label}</span>
          <code key={clean ? "clean" : "original"}>{clean ? b : a}</code>
        </div>
      ))}
      <div className="specimen-preserved">
        <span>{r.entries} requests preserved</span>
        <span>{r.errors} HTTP error</span>
        <span>{r.durationMs} ms observed span</span>
      </div>
    </div>
  );
}
function Landing({ onDemo, onLogin, onSignup, busy }) {
  const [clean, setClean] = useState(false);
  return (
    <>
      <header className="public-nav">
        <Brand config={config} />
        <nav>
          <a href="#policy">The policy</a>
          <button onClick={onLogin}>Sign in</button>
          <button onClick={onSignup}>Create account</button>
        </nav>
      </header>
      <main id="main">
        <section className="veil-hero">
          <div className="hero-copy">
            <h1>
              Timing stays.
              <br />
              Payload goes.
            </h1>
            <p>
              Rebuild browser network captures as metadata-only HAR files. Keep
              the evidence you need to discuss a slow request, without sharing
              its original payload.
            </p>
            <div className="hero-actions">
              <button
                className="primary cut-button"
                onClick={onDemo}
                disabled={busy}
              >
                Open the redaction desk <span aria-hidden="true">↗</span>
              </button>
              <span className="caption">
                Local parsing. An explicit, inspectable copy.
              </span>
            </div>
          </div>
          <div className="specimen-stage">
            <Specimen clean={clean} />
            <button
              className="strip-control"
              aria-pressed={clean}
              onClick={() => setClean(!clean)}
            >
              {clean ? "Compare original fields" : "Strip the sample"}{" "}
              <span aria-hidden="true">⇥</span>
            </button>
            <p role="status">
              {clean
                ? "Headers, bodies and original URLs are absent from the copy."
                : "Synthetic fields only. No real credentials are shown."}
            </p>
          </div>
        </section>
        <section id="policy" className="veil-method">
          <h2>
            Less to expose.
            <br />
            More to inspect.
          </h2>
          <div>
            <article>
              <h3>Rebuild from an allowlist.</h3>
              <p>
                Cookies, headers, request and response bodies, page metadata,
                original addresses and custom fields never enter the copy.
              </p>
            </article>
            <article>
              <h3>Keep relative evidence.</h3>
              <p>
                Hosts become stable placeholders. Dates move to a fixed anchor.
                Relative start times, status codes and byte sizes stay
                available.
              </p>
            </article>
            <article>
              <h3>Review before you share.</h3>
              <p>
                Inspect the generated JSON and download the exact metadata file.
                Remaining timing and size patterns may still identify activity.
              </p>
            </article>
          </div>
        </section>
        <section className="veil-closing">
          <h2>A cleaner handoff.</h2>
          <div>
            <p>
              For bug reports, performance reviews and technical support. Strict
              metadata mode is intentionally lossy; it cannot reproduce
              authenticated requests.
            </p>
            <button onClick={onSignup}>
              Create your copy library <span aria-hidden="true">↗</span>
            </button>
          </div>
        </section>
      </main>
      <Footer config={config} />
    </>
  );
}
function ImportDialog({ ws, onClose, onSaved }) {
  const [title, setTitle] = useState("New metadata copy"),
    [staged, setStaged] = useState(null),
    [error, setError] = useState("");
  return (
    <Dialog
      title="Prepare a metadata copy"
      onClose={onClose}
      className="wide-dialog"
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!staged) return setError("Choose a HAR file first.");
          const r = await ws.create({ title, input: { har: staged.har } });
          if (r) {
            onSaved(r);
            onClose();
          }
        }}
      >
        <p>
          Original fields are processed in this browser. Saving sends only the
          rebuilt metadata HAR. Timing and size information still require review
          before sharing.
        </p>
        <Field label="Copy title">
          <input
            required
            maxLength="100"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <Field
          label="Original HAR file"
          hint="Up to 2 MB, 250 entries and a seven-day span. HAR timing phases must reconcile with entry durations."
        >
          <input
            type="file"
            accept=".har,.json,application/json"
            onChange={async (e) => {
              try {
                const r = parseHAR(await fileText(e.target.files[0], 2000000));
                setStaged(r);
                setError("");
              } catch (e) {
                setError(e.message);
                setStaged(null);
              }
              e.target.value = "";
            }}
          />
        </Field>
        {staged && (
          <div className="local-observation">
            <strong>Local scan / {staged.entries} entries</strong>
            <dl>
              {[
                ["Header values", staged.counts.headers],
                ["Cookies", staged.counts.cookies],
                ["Query values", staged.counts.queryValues],
                ["Request bodies", staged.counts.requestBodies],
                ["Response bodies", staged.counts.responseBodies],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k} removed</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="caption">
              URLs and absolute dates are replaced. The original values and this
              local removal tally are not saved.
            </p>
          </div>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          {staged && (
            <button
              type="button"
              onClick={() =>
                download(
                  JSON.stringify(staged.har, null, 2),
                  "veilkit-metadata.har",
                  "application/json",
                )
              }
            >
              Download without saving
            </button>
          )}
          <button className="primary" disabled={!staged || ws.busy}>
            {ws.busy ? "Saving copy…" : "Save metadata copy"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
function Workspace({ ws }) {
  const [id, setId] = useState(null),
    [selected, setSelected] = useState(0),
    [tab, setTab] = useState("request"),
    [modal, setModal] = useState(null),
    record = ws.records.find((r) => r.id === id) || ws.records[0],
    r = record?.report,
    entry = r?.har.log.entries[Math.min(selected, r.entries - 1)],
    base = Date.UTC(2000, 0, 1);
  return (
    <>
      <AccountBar config={config} ws={ws}>
        <span>Metadata library</span>
        <button className="header-import" onClick={() => setModal("import")}>
          Prepare HAR
        </button>
      </AccountBar>
      <main id="main" className="redaction-work">
        <aside className="capture-shelf">
          <h1>Clean copies</h1>
          <p>Original payloads stay out of this library.</p>
          <button className="primary wide" onClick={() => setModal("import")}>
            Prepare a new copy
          </button>
          <div className="capture-list">
            {ws.records.map((c) => (
              <button
                key={c.id}
                aria-pressed={c.id === record?.id}
                onClick={() => {
                  setId(c.id);
                  setSelected(0);
                }}
              >
                <strong>{c.title}</strong>
                <span>
                  {c.report.entries} requests · {c.report.origins} placeholder
                  hosts
                </span>
              </button>
            ))}
          </div>
          <div className="shelf-policy">
            <strong>Strict metadata mode</strong>
            <p>
              Headers and bodies removed. Addresses replaced. No original URL is
              contacted.
            </p>
          </div>
        </aside>
        <section className="capture-canvas">
          {!record ? (
            <Empty
              title="Make a network capture easier to share."
              label="Prepare a HAR file"
              onAction={() => setModal("import")}
            >
              Import locally, inspect the removed-field counts and save only a
              metadata copy.
            </Empty>
          ) : (
            <>
              <div className="work-title">
                <div>
                  <h2>{record.title}</h2>
                  <p>
                    {r.entries} requests · {r.durationMs.toFixed(0)} ms span ·{" "}
                    {r.errors} HTTP errors
                  </p>
                </div>
                <div className="actions">
                  <button
                    onClick={() =>
                      download(
                        JSON.stringify(r.har, null, 2),
                        "veilkit-metadata.har",
                        "application/json",
                      )
                    }
                  >
                    Download HAR
                  </button>
                  <button
                    onClick={() =>
                      download(csv(r), "veilkit-timing.csv", "text/csv")
                    }
                  >
                    Timing CSV
                  </button>
                </div>
              </div>
              <div className="copy-state">
                <span>Saved copy</span>
                <p>
                  Zero stored headers, cookies or bodies. Host names and paths
                  are placeholders.
                </p>
                <button
                  className="text-action"
                  onClick={() => setModal("note")}
                >
                  Review note
                </button>
              </div>
              <div className="har-desk">
                <section className="request-waterfall">
                  <div className="waterfall-heading">
                    <span>Request / status</span>
                    <span>Relative time / duration</span>
                  </div>
                  {r.har.log.entries.map((e, i) => (
                    <button
                      className="request-row"
                      key={i}
                      aria-pressed={selected === i}
                      onClick={() => setSelected(i)}
                    >
                      <span>
                        <b>{e.request.method}</b>{" "}
                        <code>{new URL(e.request.url).host}</code>
                        <small>
                          Request {String(i + 1).padStart(3, "0")} · HTTP{" "}
                          {e.response.status}
                        </small>
                      </span>
                      <span className="waterfall-cell">
                        <i
                          style={{
                            left:
                              ((Date.parse(e.startedDateTime) - base) /
                                Math.max(1, r.durationMs)) *
                                100 +
                              "%",
                            width:
                              Math.max(
                                1,
                                (e.time / Math.max(1, r.durationMs)) * 100,
                              ) + "%",
                          }}
                        />
                        <em>{e.time} ms</em>
                      </span>
                    </button>
                  ))}
                </section>
                <section className="metadata-inspector">
                  <div
                    className="inspector-tabs"
                    role="group"
                    aria-label="Metadata views"
                  >
                    {[
                      ["request", "Entry"],
                      ["json", "HAR JSON"],
                    ].map(([k, v]) => (
                      <button
                        key={k}
                        aria-pressed={tab === k}
                        onClick={() => setTab(k)}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  {tab === "request" ? (
                    <>
                      <h3>
                        Request{" "}
                        {String(Math.min(selected, r.entries - 1) + 1).padStart(
                          3,
                          "0",
                        )}
                      </h3>
                      <dl>
                        {[
                          ["Method", entry.request.method],
                          ["Status", entry.response.status],
                          [
                            "Body size",
                            entry.response.bodySize < 0
                              ? "Unknown"
                              : num(entry.response.bodySize) + " B",
                          ],
                          ["Content type", entry.response.content.mimeType],
                          [
                            "Relative start",
                            Date.parse(entry.startedDateTime) - base + " ms",
                          ],
                          ["Duration", entry.time + " ms"],
                        ].map(([k, v]) => (
                          <div key={k}>
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="caption">
                        Original URL, IP, headers, cookies and content are
                        absent. This copy preserves correlation, not identity.
                      </p>
                    </>
                  ) : (
                    <pre tabIndex="0" aria-label="Metadata-only HAR JSON">
                      {JSON.stringify(r.har, null, 2)}
                    </pre>
                  )}
                </section>
              </div>
              <div className="copy-footer">
                <p className="caption">{record.note || r.policy}</p>
                <button
                  className="text-action danger"
                  onClick={() => setModal("delete")}
                >
                  Delete copy
                </button>
              </div>
            </>
          )}
        </section>
      </main>
      {modal === "import" && (
        <ImportDialog
          ws={ws}
          onClose={() => setModal(null)}
          onSaved={(r) => {
            setId(r.id);
            setSelected(0);
          }}
        />
      )}
      {modal === "note" && (
        <NoteDialog ws={ws} record={record} onClose={() => setModal(null)} />
      )}{" "}
      {modal === "delete" && (
        <DeleteDialog ws={ws} record={record} onClose={() => setModal(null)} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <Root config={config} landing={Landing}>
    {(ws) => <Workspace ws={ws} />}
  </Root>,
);
