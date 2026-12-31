# Authentication Integration

## Overview

Integrates GitHub OAuth authentication with ClickJournal's personal map, photograph uploads, My Places, likes and friendship functionality.

## Changes

- Integrated GitHub OAuth using Auth.js and PrismaAdapter.
- Implemented database-backed sessions and sign-out.
- Reconciled the Prisma schema while preserving existing application models and relationships.
- Preserved the original SQL migration history.
- Added `0004_authentication.sql` to support OAuth accounts, sessions and verification tokens.
- Customized OAuth user creation to satisfy existing User model requirements.
- Protected My Map, Create Post and authenticated API routes.
- Unified signup and sign-in through GitHub OAuth.
- Disabled legacy account creation to prevent unlinked accounts.
- Removed email addresses from the public user lookup response.
- Disabled browser caching of authenticated photograph responses.
- Added configurable database storage for isolated local testing.

## Environment Variables

Configure the following variables in `apps/web/.env.local` for local development:

```dotenv
AUTH_SECRET=
AUTH_GITHUB_ID=
AUTH_GITHUB_SECRET=
AUTH_URL=http://localhost:3000
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres
AZURE_STORAGE_CONNECTION_STRING=UseDevelopmentStorage=true
```

Generate AUTH_SECRET using `openssl rand -base64 32`.

Register a GitHub OAuth application with the callback URL:

`http://localhost:3000/api/auth/callback/github`

Never commit authentication credentials or environment secrets.

## Validation

- Prisma schema validation: passed.
- Prisma Client generation: passed.
- TypeScript validation: 9/9 packages passed.
- Unit tests: 13/13 passed.
- Integration tests: 38/38 passed.
- Production build: passed during integration.
- Fresh database migration: passed.
- Synthetic populated database upgrade: passed.
- Real PostgreSQL migration execution: passed.

## Manual Testing

Successfully verified:

- GitHub OAuth sign-in.
- Session persistence after refreshing.
- Sign-out and returning user sign-in.
- Protected page redirects.
- HTTP 401 responses for unauthenticated post creation and photograph access.
- Authenticated photograph upload.
- Photograph rendering on the personal map.
- My Places photograph thumbnails.
- Post persistence after signing out and signing back in.

## Outstanding Verification

- Browser-level private photograph access between two authenticated accounts. Domain-level visibility tests passed.
- Stable Azure database networking and deployment reliability.
- Production mobile testing.
- Migration failure recovery between SQL execution and migration history recording.

Existing users without linked OAuth accounts are not automatically linked by email. Account migration or linking requires a separate verified process.

Local authentication testing was performed using isolated PostgreSQL and Azurite storage. The original development database and photograph storage were preserved.

## Cloud Staging Validation

Verified in the restricted Azure staging environment:

- Separate GitHub OAuth application for cloud authentication.
- Runtime credentials supplied through Azure secret references.
- HTTPS ingress with IP-based access restrictions.
- Successful GitHub OAuth sign-in.
- Authenticated personal map rendering.
- Database connectivity through the application health endpoint.
- Photograph upload and retrieval using Azure Blob Storage.
- Memory creation and My Places rendering.
- Friends panel rendering.
- Denial of website access from an unauthorized network.

The staging database is separate from local development.
Existing local accounts and memories are not automatically
migrated to Azure.

The outbound IP address of the container can change.
Database firewall recovery is documented in the operational
runbook.

Cross-account friendship and private photograph authorization
still require manual testing with separate authenticated users.

See:

- [Azure deployment specification](specs/azure-deployment.md)
- [Azure database connectivity recovery](runbooks/azure-database-connectivity.md)
