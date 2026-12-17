# VeilKit — hackathon draft

## Elevator pitch
Keep the timing. Drop the payload.

## Inspiration
A strict metadata-only HAR transformation and review desk. The goal is to make a real review problem in cybersecurity and developer privacy inspectable and repeatable.

## What it does
Import an original HAR locally; inspect removal counts; save a metadata-only copy; review the request waterfall and JSON; export HAR or timing CSV.

The synthetic example has four requests, three placeholder origins and one HTTP error. Secret canaries disappear from the generated copy; that does not establish anonymity of remaining metadata.

## How it was built
React supplies the UI; Node and SQLite store account-owned work. UI/API/CLI share the validated domain engine. A soot-black redaction desk, a before/after specimen, a capture shelf and relative-time waterfall. A short cut animation confirms the synthetic strip action. Figtree body and League Spartan display are self-hosted OFL fonts.

## Technical challenge
The transformer builds a new allowlisted object. It discards original origins, paths, query values, fragments, headers, cookies, bodies, IPs, redirects, page metadata and vendor fields. Origins become stable host-N.invalid aliases, paths become numbered requests, and absolute dates move to 1 January 2000 with millisecond offsets preserved. Method, status, allowlisted MIME types, timing and byte sizes remain. Unknown body sizes remain -1. Timing consistency is checked within 2% or 1 ms; TLS is not counted twice inside connect.

Normal file imports are parsed in the browser. Save sends only the rebuilt copy; the server transforms it again before persistence. The local removal tally is not saved by that flow. Titles, notes and account details are user-entered server data: do not put secrets in them. Timing, size and correlation can still identify activity. This is not an anonymity guarantee, and the lossy copy cannot reproduce authenticated payloads. No original URL is fetched.

Limits: 2 MB original file, 1–250 entries and seven-day capture span. Unsupported or inconsistent input is rejected with a validation message.

## Verification and proposed impact
Eleven engine cases cover secret canaries, allowlist/idempotence, timing, origin correlation, malformed input, unknown sizes, TLS phases and contextual CSV. Batch checks cover auth, ownership, CSRF, concurrency, real browser workflows, imports/exports, restart persistence, session expiry and responsive/motion fallbacks.

No field pilot has been conducted. Next evaluate target users' time, errors and review confidence on the same exercise, then validate against authorized real data. Scenario outputs are not measured social or operational impact.

## Attribution
OpenAI Codex assisted. Pre-existing account/server/build foundations were reused and disclosed. Retain PROVENANCE.md and third-party licenses. Verify the event permits AI and this reuse.

## Demo and publication
qa/demo.mp4 records the actual local product. Screenshots, complete source/build, examples and a two-minute narration outline are included. No repository or hosted-video URL is invented. Publish the app folder and use its real links when submitting. Prepared materials are not a registration or submitted entry.
