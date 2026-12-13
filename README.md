# ClickJournal

**Capture memories. Map your experiences. Explore together.**

ClickJournal is a location-based social journaling application
that lets users document experiences through photographs,
captions, and geographic locations on an interactive map.

## Features


## Features

- Interactive personal memory map with photograph markers.
- Photo uploads with captions and geographic coordinates.
- Browser geolocation and manual location entry.
- NYC coordinate validation.
- Searchable My Places and Friends' Places collections.
- GitHub OAuth authentication.
- Friend discovery, requests, and acceptance.
- Private, friends-only and public post visibility.
- Shared photographs and likes between accepted friends.
- Owner-only post deletion with confirmation.
- Responsive desktop and mobile navigation.
- Persistent database and photograph storage.
- Containerized cloud hosting with HTTPS.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Authentication | Auth.js, GitHub OAuth |
| Database | PostgreSQL, Prisma |
| Object storage | Azure Blob Storage |
| Queue infrastructure | Azure Queue Storage |
| Local storage emulator | Azurite |
| Integration testing | Vitest, PGlite |
| Monorepo | pnpm, Turborepo |
| Containerization | Docker |
| Continuous integration | GitHub Actions |
| Container registry | GitHub Container Registry |
| Cloud hosting | Azure Container Apps |

## Get running

### Prerequisites

- Node.js 24
- pnpm 11.17.0
- Git
- A GitHub OAuth application for authenticated browser testing

Docker and an Azure account are not required for local
application development.

### Install

Clone the repository and install its dependencies:

```bash
git clone https://github.com/b-mozz/clickJournal.git
cd clickJournal
pnpm install
pnpm prisma:generate
```

### Configure authentication

Review `.env.example` and
[Authentication integration](docs/authentication-integration.md)
before configuring your local environment.

Use a separate GitHub OAuth application for local development.

Create apps/web/.env.local using the root .env.example
as a reference. Populate AUTH_GITHUB_ID and
AUTH_GITHUB_SECRET with your local OAuth credentials.

Generate AUTH_SECRET with:

```bash
openssl rand -base64 32
```

Keep AUTH_URL set to http://localhost:3000.
Ensure DATABASE_URL points to your local database,
not the shared cloud environment.

The local OAuth callback is:

```text
http://localhost:3000/api/auth/callback/github
```

Keep environment files and authentication credentials out of Git.

### Start development

```bash
pnpm dev
```

This starts the local development processes, including
the web application, PostgreSQL, worker, and Azurite.

Open http://localhost:3000 in your browser.

For database migration and configuration details, see
[Database migrations](docs/specs/database/migrations.md).

## Architecture

```mermaid
flowchart TD
    Browser[Web browser] --> Web[Next.js web application]
    Browser <-->|OAuth redirects| GitHub[GitHub OAuth]
    Web --> Auth[Auth.js]
    Web --> Domain[Domain services]
    Auth --> DB[(PostgreSQL)]
    Domain --> DB
    Domain --> Services[Storage services]
    Services --> Blob[Azure Blob Storage]
    Services --> Queue[Azure Queue Storage]
```

The web application handles the user interface and authenticated
API requests. Shared domain packages contain business logic,
while database and storage packages provide persistence.

Local development uses PostgreSQL and Azurite.
The Azure staging deployment uses managed PostgreSQL and
Azure Storage.

Queue infrastructure is provisioned, but the background worker
is not deployed as part of the staging web application.

## Monorepo layout

```text
clickJournal/
├── apps/
│   ├── web/          # Next.js application
│   ├── worker/       # Background processing
│   ├── db-server/    # Local PostgreSQL
│   └── migrate/      # Database migrations and seed
├── packages/
│   ├── auth/         # Shared authentication
│   ├── db/           # Database access
│   ├── domain/       # Business logic
│   ├── log/          # Logging
│   └── services/     # Storage and queue services
├── tests/
│   └── integration/  # Integration tests
├── docs/             # Architecture and operations
├── .github/          # CI and container publishing
└── Dockerfile        # Web application container
```

See [STRUCTURE.md](STRUCTURE.md) for workspace boundaries
and dependency rules.

## Commands

| Command | Purpose |
|---|---|
| `pnpm install` | Install workspace dependencies |
| `pnpm prisma:generate` | Generate the Prisma client |
| `pnpm dev` | Start local development |
| `pnpm dev:web` | Start the web application |
| `pnpm db:dev` | Start local PostgreSQL |
| `pnpm azurite` | Start the local storage emulator |
| `pnpm db:migrate` | Apply pending database migrations |
| `pnpm db:seed` | Seed development data |
| `pnpm test` | Run workspace tests |
| `pnpm test:integration` | Run integration tests |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm typecheck` | Check TypeScript types |
| `pnpm build` | Build the workspace |
| `pnpm start` | Start the built web application |

Confirm the target database before running migrations or
seed commands. Never seed a shared cloud database without
explicit approval.

## Cloud deployment

```mermaid
flowchart LR
    Repo[GitHub repository] --> CI[GitHub Actions]
    CI --> Registry[GitHub Container Registry]
    Registry -->|Manual deployment| ACA[Azure Container Apps]
    User[Browser] -->|HTTPS| ACA
    Secrets[Azure Secrets] --> ACA
    ACA --> PG[(Azure PostgreSQL)]
    ACA --> Storage[Azure Blob Storage]
    ACA <-->|Authentication| OAuth[GitHub OAuth]
```

GitHub Actions validates the application and publishes
versioned container images to GitHub Container Registry.

Azure Container Apps runs the web container. Database,
storage, and authentication credentials are supplied through
Azure secret references rather than committed configuration.

The staging website is publicly reachable over HTTPS.
Protected application features require GitHub authentication.

The application connects to PostgreSQL using a restricted
database role rather than the database administrator account.

Database connectivity currently uses the Azure services
firewall rule. This is a staging networking compromise,
not a private production network configuration.

The application exposes `/api/health` for database
connectivity verification.

| Response | Meaning |
|---|---|
| HTTP 200 | Application and database are reachable |
| HTTP 503 | Application responds but database check fails |

Container publishing is automated. Azure deployment and
rollback are manual operations.

## Testing

Run the automated checks:

```bash
pnpm prisma:generate
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
```

Integration tests use PGlite and do not require a running
cloud database.

Cloud staging validation covers:

- HTTPS application access.
- Database health checks.
- GitHub OAuth sign-in.
- Authorized and unauthorized network access.
- Photograph upload and retrieval.
- Geolocation and map rendering.
- Memory creation and My Places rendering.
- Friends panel rendering.

Multi-user friendship and cross-account privacy testing
require separate authenticated accounts.

## Rules of the road

- Use pnpm for workspace commands.
- Keep deployable processes in `apps/`.
- Keep shared logic in `packages/`.
- Never trust client-supplied user identities.
- Scope protected database queries to authenticated users.
- Treat database migrations as append-only.
- Never commit credentials or local service data.
- Update the relevant specification when behavior changes.
- Submit changes through reviewed pull requests.

See [CONTRIBUTING.md](CONTRIBUTING.md) and
[AGENTS.md](AGENTS.md) for the full repository conventions.

## FAQ

### Why is my map empty after signing in?

Local development and cloud staging use separate databases.
New accounts start without memories.

### Why can I not access the staging website?
Verify internet connectivity, application health and GitHub
authentication. Contact the deployment maintainer if the
application remains unavailable.

### Why does the health endpoint return HTTP 503?

The application is responding, but its database connection
failed. Check database configuration and network access.
Azure container outbound IP changes can invalidate a
previously configured database firewall rule.

### Is the staging environment production-ready?

Staging supports application validation. Stable outbound
networking, multi-user privacy validation, deployment
automation, and operational monitoring require further work
before a broader release.

## Documentation

Start with the [documentation index](docs/README.md).

- [System structure](STRUCTURE.md)
- [Authentication](docs/authentication-integration.md)
- [Database migrations](docs/specs/database/migrations.md)
- [Personal map](docs/specs/map/my-map.md)
- [Post creation](docs/specs/posts/create-post.md)
- [Photo uploads](docs/specs/posts/post-photo.md)
- [Friendships](docs/specs/friends/friendship.md)
- [Friends interface](docs/specs/friends/friends-ui.md)
- [Architecture decisions](docs/adr/README.md)
- [Operational runbooks](docs/runbooks/README.md)
- [Postmortems](docs/postmortems/README.md)
- [Azure deployment architecture](docs/specs/azure-deployment.md)
- [Azure deployment procedure](docs/runbooks/azure-deployment.md)
- [Database connectivity recovery](docs/runbooks/azure-database-connectivity.md)
