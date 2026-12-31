# @clickjournal/web

The Next.js web application provides ClickJournal's
browser interface, authentication, and HTTP API.

## Responsibilities

- Landing page and GitHub OAuth authentication.
- Authenticated personal memory map.
- Post creation with photograph uploads.
- Geographic location selection.
- My Places search and photograph display.
- Friend discovery and request management.
- Authenticated API routes and database health checks.

## Public surface

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/login` | Authentication entry point |
| `/map` | Authenticated personal map |
| `/api/auth/*` | Auth.js authentication endpoints |
| `/api/health` | Database connectivity health check |
| `/api/users/search` | Authenticated user search |
| `/api/friendships` | Authenticated friendship listing |

## Dependencies

The web application uses shared workspace packages
for database access, domain logic, authentication,
logging, and storage services.

Business logic belongs in shared packages rather than
being duplicated across HTTP route handlers.

## Local development

From the repository root:

```bash
pnpm install
pnpm prisma:generate
pnpm dev
```

Configure local OAuth credentials in `apps/web/.env.local`
using the root `.env.example` as a reference.

Open http://localhost:3000.

To run the web process separately while its required
local services are already running:

```bash
pnpm dev:web
```

## Cloud deployment

The web application runs as a Linux AMD64 Docker
container on Azure Container Apps.

It uses managed PostgreSQL, Azure Blob Storage,
and GitHub OAuth.

Runtime credentials are supplied through Azure secrets.
The container listens on port 3000.

Staging access is restricted through an IP allowlist.

## Related documentation

- [Authentication integration](../../docs/authentication-integration.md)
- [Azure deployment specification](../../docs/specs/azure-deployment.md)
- [Azure deployment runbook](../../docs/runbooks/azure-deployment.md)
- [Monorepo structure](../../STRUCTURE.md)
