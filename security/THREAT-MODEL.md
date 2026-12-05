# Threat model (rule 1.6) — keep it to one page; review when the architecture changes

Reviewed: 2026-12-05

ImageArtifex is a local image editor: a Node CLI (`bin/artifex.js`) and a local HTTP server
(`src/server.js`, default `127.0.0.1:4747`) that serves the browser editor (`web/`). Each project is a
folder on the user's own disk (`history.jsonl`, `assets/`, `imports/`). Nothing is hosted and nothing is
sent to us; an AI agent the user chooses may drive the CLI or the HTTP API.

## What we protect
- The user's images and project history on their own computer.
- Other files on that computer: ops accept file paths (layer `src`, `from`), and the server writes
  uploads into project folders.

## Entry points
- HTTP API on localhost: `/api/ops`, `/api/upload`, `/api/projects`, `/api/export`, `/api/state`, `/api/events`
  (described in `docs/openapi.json`). No authentication.
- CLI commands, run by the user or by an AI agent the user points at the folder.
- Image files the user opens: PNG, JPEG, WebP, AVIF, PSD (`ag-psd`), XCF (`src/xcf.js`), decoded by
  `@napi-rs/canvas`.

## Trust boundaries
- Browser tab ↔ local server (plain HTTP on loopback only).
- Untrusted image files → decoders (native code in `@napi-rs/canvas`, JS parsers for PSD/XCF).
- AI agent → CLI/API: the agent acts with the user's file permissions.

## Top threats and what stops them
| Threat | Mitigation | Rule |
|---|---|---|
| Another machine reaches the editor API | server binds `127.0.0.1` by default | 11.9 |
| Path traversal in static files, assets or project names | `sendFile` resolves and checks the base folder; project names match a strict pattern and must sit directly in the root | 7.7 |
| A web page the user visits sends requests to `127.0.0.1:4747` (CSRF, DNS rebinding) | `src/server.js` `rejectForeignRequest`: Host must be a loopback name with our port; cross-site `Origin` / `Sec-Fetch-Site` refused (403); tested in `test/server-guard.test.js` (fixed 2026-12-05) | 7.7, 14.2 |
| Malformed PSD/XCF/image crashes or exploits a decoder | lockfile pins versions; `pnpm audit` and tests in CI (`.github/workflows/ci.yml`) | 5.1, 7.1 |
| Vulnerable dependency | lockfile committed; no Dependabot or audit workflow yet | 5.9, 7.1 |

## Open risks
None open. Fixed 2026-12-05: R-IMG-01/02 (request guard), R-IMG-03 (CI), R-IMG-04 (pnpm 12.25.1).
