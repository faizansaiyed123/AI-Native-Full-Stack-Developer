# AI-native workflow note

This note records actual assistance and verification, rather than the volume of generated code. It will be updated after the manual browser and deployment checks.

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
- The first frontend CI configuration attempted npm caching before a package lockfile existed. That cache setting was removed rather than adding a fragile path; the corrected workflow completed successfully.
- The implementation deliberately uses a seeded-user header for this assessment instead of pretending that a mock identity mechanism is production authentication. A real identity provider is explicitly documented as required before production use.
- Real-time collaboration infrastructure and unrelated platform features were left out to protect the core document, persistence, import, and sharing flows.

## How correctness and reliability were checked

- GitHub Actions ran the backend against PostgreSQL 16. Alembic migration and demo seeding succeeded, and all five API tests passed.
- The passing API tests cover document persistence/reopening, owner/editor/viewer permissions, denial of unshared access, missing demo identity, UTF-8 text import, owner-only share management, and revocation behaviour.
- The frontend CI workflow completed npm install, TypeScript checking, and the Next.js production build successfully.
- Latest green runs for commit 09fa619:
  - Backend: https://github.com/faizansaiyed123/AI-Native-Full-Stack-Developer/actions/runs/46043674867
  - Frontend: https://github.com/faizansaiyed123/AI-Native-Full-Stack-Developer/actions/runs/46043674900
- The backend test run emitted one non-failing Starlette deprecation warning about the httpx-based TestClient. It did not affect the successful test result.
- A live Vercel deployment has not been completed. Project creation was blocked because the Vercel team has no GitHub Login Connection for this repository. No deployment URL or live verification is claimed.
- Manual browser refresh, rich-text formatting, share/revoke, and mobile layout checks remain pending.

Only checks that are actually executed will be marked complete.
