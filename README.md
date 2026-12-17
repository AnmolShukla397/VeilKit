# VeilKit

Keep the timing. Drop the payload.

**Field:** Cybersecurity and developer privacy. A strict metadata-only HAR transformation and review desk.

![Working interface](qa/workspace-1440.png)

## Run the included build

Install **Node.js 24+**, then from this folder:

~~~sh
node server/dev.mjs
~~~

Open [http://localhost:9901](http://localhost:9901). No npm installation, API key, Python environment or paid service is needed for the included build. Open the isolated example or create an account. New accounts start empty. Accounts and work persist in .data/workspace.sqlite3; retain that directory. Example accounts cannot be recovered after sign-out.

## Develop from source

~~~sh
npm ci
npm test
npm run build
npm start
~~~

Rebuild after edits; the local adapter reloads the built server module. Ctrl+C stops it. PORT selects another loopback port; APP_DB selects a SQLite file for local operations.

## Working features

Import an original HAR locally; inspect removal counts; save a metadata-only copy; review the request waterfall and JSON; export HAR or timing CSV.

Persistent email/password accounts, profile editing, sign-out inside the profile, owner checks, CSRF rejection, version-conflict handling and idempotent mutations are included. Forms have validation, loading and error feedback; new accounts have real empty states.

## Method and boundaries

The transformer builds a new allowlisted object. It discards original origins, paths, query values, fragments, headers, cookies, bodies, IPs, redirects, page metadata and vendor fields. Origins become stable host-N.invalid aliases, paths become numbered requests, and absolute dates move to 1 January 2000 with millisecond offsets preserved. Method, status, allowlisted MIME types, timing and byte sizes remain. Unknown body sizes remain -1. Timing consistency is checked within 2% or 1 ms; TLS is not counted twice inside connect.

Normal file imports are parsed in the browser. Save sends only the rebuilt copy; the server transforms it again before persistence. The local removal tally is not saved by that flow. Titles, notes and account details are user-entered server data: do not put secrets in them. Timing, size and correlation can still identify activity. This is not an anonymity guarantee, and the lossy copy cannot reproduce authenticated payloads. No original URL is fetched.

Limits: 2 MB original file, 1–250 entries and seven-day capture span. Unsupported or inconsistent input is rejected with a validation message.

## Standalone CLI

The bundled CLI requires no installed packages:

~~~sh
node dist/cli.mjs examples/capture.har
node dist/cli.mjs examples/capture.har har > metadata.har
node dist/cli.mjs examples/capture.har csv > timing.csv
~~~

Input is a plain configuration or exported input envelope. VeilKit also accepts plain HAR or input.har. Output is stdout; errors are stderr. Exit codes: 0 success/help, 1 invalid input/file/format, 2 missing input. Use node dist/cli.mjs --help for syntax.

## Stack and structure

React 19, native CSS, esbuild, Node HTTP/Web Crypto and SQLite. No 3D dependency is required for this interface.

- lib/engine.mjs: validated deterministic engine and exports.
- domain.mjs: server-calculated records and allowed actions.
- web/: product UI and reused auth/form/dialog foundations.
- server/: local adapter, schema, session/CSRF and ownership logic.
- scripts/build.mjs: browser assets, embedded API and standalone CLI.
- tests/engine.test.mjs: Eleven engine cases cover secret canaries, allowlist/idempotence, timing, origin correlation, malformed input, unknown sizes, TLS phases and contextual CSV.
- examples/: synthetic fixtures for UI, CLI and tests.
- dist/: complete prebuilt distribution.
- qa/: screenshots, recorded demo and inspection evidence.

## Evidence and references

The synthetic example has four requests, three placeholder origins and one HTTP error. Secret canaries disappear from the generated copy; that does not establish anonymity of remaining metadata.

[Chrome HAR export reference](https://developer.chrome.com/docs/devtools/network/reference/#save-as-har). Chrome already offers sanitized-header export; this project independently provides a stricter, lossy metadata workflow. HAR sanitization is not claimed as a new invention.

Read SECURITY.md, PROVENANCE.md, DESIGN.md, QA.md and SUBMISSION.md. This is a complete local prototype, not a managed public service. Code is MIT; fonts/libraries retain their notices. No hosted service or submitted hackathon entry is claimed.

## Repository

[GitHub source](https://github.com/AnmolShukla397/VeilKit). Source, reproducible examples, tests and a runnable prebuilt distribution are included.
