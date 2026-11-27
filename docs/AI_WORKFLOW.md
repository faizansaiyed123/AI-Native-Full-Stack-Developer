# AI-native workflow note

This note records actual assistance and verification, rather than the volume of generated code. It will be updated after local/browser and deployment checks.

## AI tools used

- ChatGPT (GPT-6): requirements breakdown, architecture discussion, implementation planning, code drafting, and design/code review.
- GitHub-connected repository tools: used by ChatGPT to create and inspect commits in this repository. This is the repository integration, not a separate AI coding assistant.

No Copilot, Cursor, Claude, or other AI coding tools have been used in this work so far.

## Where AI materially sped up the work

- Turned the assignment brief into a focused implementation sequence and separated frontend, API, persistence, and verification concerns.
- Helped settle on a conventional FastAPI, SQLAlchemy, PostgreSQL, Next.js, and Tiptap architecture.
- Accelerated repetitive implementation work: database models, Pydantic schemas, API routes, migrations, typed API client, Tiptap editor controls, and test scaffolding.
- Helped structure the user-facing workspace and responsive styling while keeping the interface connected to real API operations.

## What was changed, checked, or deliberately rejected

- The initial document-list query used an outer join that could return duplicate owned documents when several people had access. It was reviewed and changed to use a distinct result set.
- A separate unique constraint on the document/user share pair was removed after review because the same pair is already the composite primary key.
- Autosave was reviewed for the case where a user navigates away before the debounce timer fires. The editor now flushes pending content before leaving and serializes content saves so an older request cannot overwrite a newer edit.
- The share dialog initially assumed a fixed owner identity. It was changed to resolve the actual document owner from the seeded-user list.
- The implementation deliberately uses a seeded-user header for this assessment instead of pretending that a mock identity mechanism is production authentication. A real identity provider is explicitly documented as required before production use.
- Real-time collaboration infrastructure and unrelated platform features were left out to protect the core document, persistence, import, and sharing flows.

## How correctness and reliability are being checked

- API tests use an isolated in-memory SQLite database, while the application and migration target PostgreSQL.
- Tests cover saving and reopening rich-text JSON, owner/editor/viewer permissions, denial of unshared access, missing demo identity, and UTF-8 text import.
- GitHub Actions is configured to apply migrations, seed a PostgreSQL service, and run the backend test suite on pushes and pull requests to main.
- Execution status: the test suite and frontend typecheck/build have not yet been executed in a local or CI environment available during this implementation session. No passing result is claimed.
- Manual browser refresh, rich-text formatting, share/revoke, mobile layout, and deployment checks remain pending.

Only checks that are actually executed will be marked complete.
