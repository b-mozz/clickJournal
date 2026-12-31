---
type: infrastructure
---

# Azure deployment

## Purpose

Provide a reproducible cloud environment for ClickJournal
with persistent database and photograph storage, authenticated
application access, and runtime configuration separated from
application source code.

## Architecture

```mermaid
flowchart TD
    Git[GitHub repository] --> CI[GitHub Actions]
    CI --> GHCR[GitHub Container Registry]
    GHCR -->|Manual deployment| Web[Azure Container Apps]
    Browser[Approved browser] -->|HTTPS| Web
    Web --> PG[(PostgreSQL Flexible Server)]
    Web --> Blob[Azure Blob Storage]
    Web -.-> Queue[Azure Queue Storage]
    Web <-->|OAuth| Auth[GitHub]
    Secrets[Azure Secrets] --> Web
```

The queue is provisioned infrastructure. The background
worker is outside the staging web deployment.

## Where it lives

| Component | Location |
|---|---|
| Container definition | `Dockerfile` |
| Container build exclusions | `.dockerignore` |
| Continuous integration | `.github/workflows/ci.yml` |
| Container publishing | `.github/workflows/publish-container.yml` |
| Web application | `apps/web/` |
| Database client | `packages/db/` |
| Storage adapter | `packages/services/` |
| Database migrations | `apps/migrate/` |

## Runtime configuration

| Variable | Source |
|---|---|
| `DATABASE_URL` | Azure secret: `database-url` |
| `AZURE_STORAGE_CONNECTION_STRING` | Azure secret: `storage-connection-string` |
| `AUTH_SECRET` | Azure secret: `auth-secret` |
| `AUTH_GITHUB_ID` | Azure secret: `github-id` |
| `AUTH_GITHUB_SECRET` | Azure secret: `github-secret` |
| `AUTH_URL` | HTTPS application origin |
| `PG_POOL_MAX` | 1 |

Local development and cloud staging use separate
authentication credentials, databases, and storage.

Secrets must not appear in Git, container build arguments,
documentation, or application logs.

## Container contract

- The web container listens on port 3000.
- Container images target Linux AMD64.
- GitHub Actions validates code before publishing images.
- Images are published with commit SHA and staging tags.
- Cloud deployments reference a specific commit SHA tag.
- Runtime credentials are supplied through secret references.

Container publishing is automated. Azure deployment is manual.

## Networking

- External application ingress uses HTTPS.
- Insecure connections are disabled.
- Staging ingress permits approved public IPv4 addresses.
- Individual addresses use explicit /32 CIDR notation.
- Requests from unapproved networks are rejected.
- Database access is restricted by PostgreSQL firewall rules.
- PostgreSQL connections use TLS certificate verification.
- Blob containers do not permit anonymous public access.

Application ingress restrictions and database firewall rules
serve different purposes. Browser access does not require
direct database access.

## Persistence

PostgreSQL stores application records, including users,
authentication records, posts, and friendships.

Azure Blob Storage stores uploaded photographs in the
private attachments container.

Azure Queue Storage provides the jobs queue. A deployed
background worker is outside the staging scope.

Database migrations are applied using:

```bash
pnpm db:migrate
```

Migrations are append-only. Confirm the target database
before executing migration or seed commands.

## Health contract

The application exposes GET /api/health.

| HTTP status | Response | Meaning |
|---|---|---|
| 200 | `{"status":"ok","db":"ok"}` | Database query succeeds |
| 503 | `{"status":"ok","db":"error"}` | Application responds but database query fails |

A successful health check does not independently establish
OAuth, photograph storage, or cross-account authorization
health.

## Operational constraints

The staging environment uses restricted public database
connectivity with an individually authorized outbound IP.

Container outbound IP addresses can change, invalidating
the PostgreSQL firewall rule.

The recovery procedure updates the specific container
firewall rule and verifies database health.

This is a staging limitation, not a permanent network
reliability guarantee.

Public release requires further security, operational,
and multi-user validation.

## Verify

Run the automated checks:

```bash
pnpm prisma:generate
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
```

Verify the cloud environment from an approved network:

1. Confirm the HTTPS health endpoint returns HTTP 200.
2. Sign in through the cloud GitHub OAuth application.
3. Create a private post with a test photograph.
4. Confirm the photograph appears on the map.
5. Confirm the post appears in My Places.
6. Refresh and verify persistence.
7. Sign out and sign in again to verify persistence.
8. Open the Friends panel.
9. Verify that an unapproved network is denied access.
10. Use separate accounts to verify friendship requests
    and private post authorization.

Use non-sensitive test photographs and public landmark
coordinates for shared evidence.


## Staging security configuration

- Public HTTPS ingress supports authenticated testing
  across different devices and networks.
- GitHub OAuth provides application authentication.
- PostgreSQL connections require TLS.
- The application uses a restricted database role.
- Database administrator credentials are reserved for
  administrative and migration operations.
- Runtime credentials are supplied through Azure secrets.
- Anonymous photograph storage access is disabled.
- Photograph retrieval enforces post visibility rules.
- Azure services firewall access is a temporary staging
  networking compromise.
- Private networking and stable outbound connectivity
  remain future infrastructure improvements.
- Container publishing is automated, while deployment
  and rollback remain manual operations.


## Key ADRs

- [ADR-0001: Containerized Azure deployment](../adr/0001-containerized-azure-deployment.md)
