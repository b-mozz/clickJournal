# ADR-0001: Containerized Azure deployment

## Status

Proposed

## Context

ClickJournal requires a remotely accessible environment
for application testing, team collaboration, and project
demonstrations.

Local PostgreSQL and Azurite support development but do
not provide a shared cloud environment.

The deployment must support:

- Repeatable application builds.
- Persistent database and photograph storage.
- HTTPS access and GitHub OAuth authentication.
- Secure runtime configuration.
- A limited student cloud budget.
- Isolation between local development and cloud staging.

The alternatives are to run the application on a developer
machine, maintain a cloud virtual machine, or deploy a
containerized application using managed cloud services.

## Decision

Use Docker to package the ClickJournal web application
and GitHub Actions to validate and publish container images
to GitHub Container Registry.

Deploy the web container to Azure Container Apps using
a Consumption-based Express environment.

Use:

- Azure Database for PostgreSQL Flexible Server.
- Azure Blob Storage for photographs.
- Azure Queue Storage for queue infrastructure.
- Azure Container App secrets for runtime credentials.
- GitHub OAuth with separate local and cloud applications.
- HTTPS ingress with IP-based staging access restrictions.

Deploy container images by immutable commit SHA tags
rather than relying on a mutable staging tag.

Keep Azure deployment separate from container publishing
until automated deployment and rollback are implemented.

## Consequences

### Benefits

- Developers can test a shared application without
  installing the local development environment.
- Managed services reduce infrastructure maintenance.
- Container images provide repeatable deployment artifacts.
- Cloud data remains separate from local development data.
- Runtime credentials are not stored in container images
  or committed application configuration.
- HTTPS supports browser geolocation and OAuth callbacks.

### Tradeoffs

- Cloud resources consume subscription credits.
- External service availability affects application health.
- Express environment capabilities may constrain networking
  and custom-domain configuration.
- Container outbound IP changes can invalidate database
  firewall rules.
- Initial deployment and recovery require manual operations.
- Network access restrictions require tester coordination.

### Remaining work

- Establish reliable database outbound connectivity.
- Replace database administrator credentials with a
  least-privilege application database identity.
- Review registry visibility and audit published artifacts.
- Automate deployment and validate rollback.
- Establish operational monitoring and cost controls.
- Validate multi-user authorization and privacy.
- Confirm institutional demo-domain requirements.

The restricted staging deployment is not a declaration
of public production readiness.

## See also

- [Azure deployment specification](../specs/azure-deployment.md)
- [Database migrations](../specs/database/migrations.md)
- [Authentication integration](../authentication-integration.md)
