# AI-native workflow note

This note records actual assistance and verification, rather than the volume of AI-generated code. It will be updated again after frontend, end-to-end, and deployment checks.

## AI tools used

- **ChatGPT (GPT-6):** requirements breakdown, architecture discussion, implementation planning, code drafting, and review of the API design.
- **GitHub-connected repository tools:** used by ChatGPT to create and inspect repository commits. This is the repository integration, not a separate AI coding assistant.

No Copilot, Cursor, Claude, or other AI coding tools have been used in this work so far.

## Where AI materially sped up the work

- Turned the assignment brief into a focused implementation sequence and separated frontend, API, persistence, and verification concerns.
- Helped establish the FastAPI/SQLAlchemy/PostgreSQL architecture and generate the initial API/model/schema/migration scaffolding.
- Accelerated repetitive setup work such as configuration, SQLAlchemy models, Pydantic schemas, route definitions, and test scaffolding.

## What was changed or deliberately rejected

- The initial implementation pass of the document-list query used an outer join that could return duplicate owned documents when multiple people had access. It was reviewed and corrected with a distinct result set.
- A separate unique constraint on the document/user share pair was removed after review because the same pair is already the composite primary key.
- The implementation deliberately uses a seeded-user header for this assessment instead of pretending that a mock identity mechanism is production authentication. A real identity provider is explicitly documented as required before production use.
- Real-time collaboration infrastructure and unrelated platform features were left out to protect the core document, persistence, import, and sharing flows.

## How correctness and reliability are being checked

- API tests use an isolated in-memory SQLite database, while the application and migration target PostgreSQL.
- Tests cover saving and reopening rich-text JSON, owner/editor/viewer permissions, denial of unshared access, missing demo identity, and UTF-8 text import.
- **Execution status:** the test suite has been written but has not yet been run in the current development environment. No passing result is claimed yet.
- Manual UI walkthrough, browser refresh checks, deployment health, and the final video walkthrough remain pending until the frontend and deployment are complete.

Only checks that are actually executed will be marked complete here.
