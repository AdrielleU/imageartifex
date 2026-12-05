# Data classification and flow (rules 4.1–4.7)

Reviewed: 2026-12-05

The project runs only on the user's computer. It collects nothing and sends nothing to the maintainers.

| Data | Class | Comes from | Stored in | Who can access (15.3) | Retention (21.4) |
|---|---|---|---|---|---|
| User images, imports and exports | user-owned; may be confidential or contain PII (faces, documents) | the user (open, upload, paste) | project folder on the user's disk (`assets/`, `imports/`) | the user, and any agent or process they run | until the user deletes the project |
| Edit history (`history.jsonl`) | user-owned | the editor, CLI, AI agent | project folder | the user | until the user deletes it |
| Sample images (`samples/`) | public | maintainers | git repo | anyone | life of the repo |

## Encryption per data store (rules 14.1–14.12)
| Store | At rest | In transit | In backup | Keys held by |
|---|---|---|---|---|
| Project folders on the user's disk | user's own disk encryption (not controlled by the project) | — | user's own backups | the user |
| Browser ↔ local server | — | plain HTTP over loopback only (`127.0.0.1`); no TLS | — | — |
| Git repo (code, samples) | GitHub-managed | TLS | — | GitHub |

## Third-party services that receive data (rules 20.2, 20.3)
| Service | Data it receives | Agreement (SOC 2 report / BAA / DPA) |
|---|---|---|
| None from the app | — | — |
| An AI agent the user chooses (e.g. Claude Code, a local model) | whatever the user lets it read: commands, history text, images | between the user and that provider |

Classes: public · internal · confidential · PHI/PII.

## Rules for this project
- Test data is synthetic: `samples/` and `test/` hold only made-up images.
- Real user images never enter git; `demo/` is git-ignored. Data file types (csv, xls*, pdf, db, sqlite,
  zip, logs) still need adding to `.gitignore` (4.4).
