# Architecture

## Runtime boundaries

The application is a small three-part system:

- **Next.js client:** document list, editor, import flow, and share controls. Tiptap owns the editor interaction model and produces JSON.
- **FastAPI API:** validates requests, resolves the selected demo identity, enforces document permissions, and coordinates persistence.
- **PostgreSQL:** stores users, documents, and document-share records. Alembic owns schema changes.

The browser never decides whether a user is allowed to read or mutate a document. The API makes that decision on every document request.

## Backend request path

\`\`\`text
HTTP request
  -> FastAPI router
  -> demo-user dependency (X-User-Id)
  -> Pydantic request validation
  -> document access check
  -> SQLAlchemy session / model
  -> PostgreSQL
\`\`\`

Route handlers stay focused on HTTP concerns. Permission lookup is isolated in \`services/permissions.py\`; database models and Pydantic request/response schemas are separate.

## Data model

- **users:** stable demo identity, email, and display name.
- **documents:** owner, title, Tiptap document JSON, creation time, and update time.
- **document_shares:** one record per document/user pair with either \`editor\` or \`viewer\` permission. The composite primary key prevents duplicate shares.

Deleting a document cascades to its share rows. Deleting a seeded user cascades to documents they own and share records associated with them.

## Permission rules

| Action | Owner | Editor | Viewer |
|---|---:|---:|---:|
| List and read document | Yes | Yes | Yes |
| Update title and content | Yes | Yes | No |
| Grant/change/revoke shares | Yes | No | No |
| Delete document | Yes | No | No |

An inaccessible document is returned as 404 rather than exposing its existence. An authenticated demo user without an edit permission receives 403 when attempting to mutate a viewer-only document.

## Rich-text and import format

The editor saves Tiptap JSON in a PostgreSQL JSON column. This preserves document structure and marks across refreshes without storing executable HTML. The API checks the root document shape before accepting content.

The current import workflow accepts UTF-8 \`.txt\` files up to 1 MB. Each input line becomes a paragraph node. Unsupported extensions, oversized files, and invalid UTF-8 data receive explicit client errors.

## Demo identity and production boundary

The assessment permits seeded users. The API therefore uses the \`X-User-Id\` header to switch among three seeded identities for a simple reviewer walkthrough. This is a demo identity mechanism only: it does not prove a caller owns that identity. A production deployment must replace it with authenticated sessions or verified tokens and derive the user ID from the verified principal.

## Deliberate scope decisions

Real-time co-editing, presence, comments, version history, external identity providers, and distributed job infrastructure are excluded from the core implementation. They are not needed to demonstrate document persistence and role-based sharing, and would increase delivery risk within the assessment timebox.
