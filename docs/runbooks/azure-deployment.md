# Deploy the ClickJournal web container

**Use when:** A tested container image needs to be deployed
to the existing Azure staging environment.

**Last drilled:** Never as a complete redeployment procedure.
Initial deployment and individual configuration steps have
been exercised successfully.

## Before you start

- Confirm Azure CLI authentication and subscription.
- Confirm access to the existing Container App.
- Confirm GitHub Actions checks have passed.
- Identify the exact container image commit SHA.
- Record the currently deployed image for recovery.
- Confirm database migration compatibility.
- Keep staging access restrictions enabled.
- Do not expose credentials in terminal output or Git.

A deployment can interrupt active sessions and change
the container's outbound IP address.

## Steps

### 1. Identify the target resources

Set the resource group, application name, and new image:

```bash
RG="your-resource-group"
APP="your-container-app"
IMAGE="ghcr.io/b-mozz/clickjournal:COMMIT_SHA"
```

Replace the placeholders with the approved environment
values and tested commit SHA.

### 2. Verify Azure authentication

```bash
az account show --query '{Name:name,State:state}' -o table
```

Confirm the intended subscription before continuing.

### 3. Record the existing image

```bash
az containerapp show \
  --name "$APP" \
  --resource-group "$RG" \
  --query 'properties.template.containers[].image' \
  -o tsv
```

Retain the previous image reference for recovery.

### 4. Verify required secrets

```bash
az containerapp secret list \
  --name "$APP" \
  --resource-group "$RG" \
  --query '[].name' \
  -o table
```

Confirm the database, storage, GitHub OAuth, and Auth.js
secrets exist. Do not display their values.

### 5. Review database migrations

Inspect pending migration files and confirm that the
new and previous application images are compatible
with the resulting schema.

Apply required migrations using the approved database
configuration:

```bash
pnpm db:migrate
```

Never edit an applied migration or seed cloud data
without explicit approval.

### 6. Deploy the tested image

```bash
az containerapp update \
  --name "$APP" \
  --resource-group "$RG" \
  --image "$IMAGE" \
  --output none
```

### 7. Inspect deployment status

```bash
az containerapp show \
  --name "$APP" \
  --resource-group "$RG" \
  --query '{Status:properties.provisioningState,Running:properties.runningStatus,Revision:properties.latestRevisionName}' \
  -o json
```

```bash
az containerapp revision list \
  --name "$APP" \
  --resource-group "$RG" \
  -o table
```

### 8. Verify ingress security

```bash
az containerapp show \
  --name "$APP" \
  --resource-group "$RG" \
  --query 'properties.configuration.ingress' \
  -o json
```

Confirm HTTPS configuration, target port 3000, and
the approved IP allowlist.

Do not continue if access restrictions are missing.

### 9. Verify application health

Retrieve the configured hostname:

```bash
HOST=$(az containerapp show \
  --name "$APP" \
  --resource-group "$RG" \
  --query 'properties.configuration.ingress.fqdn' \
  -o tsv)
```

```bash
curl -i "https://$HOST/api/health"
```

Expect HTTP 200 with:

```json
{"status":"ok","db":"ok"}
```

If the database check fails, follow the database
connectivity recovery runbook.

## Verify it worked

- Provisioning succeeds.
- The intended container image is deployed.
- The active application revision is healthy.
- The HTTPS health endpoint returns HTTP 200.
- Approved networks can access the application.
- Unapproved networks are denied access.
- GitHub OAuth sign-in succeeds.
- A test photograph can be uploaded and retrieved.
- Existing memories remain available.

## If this didn't work

Stop the deployment process and preserve diagnostic
information.

If external ingress is enabled without the approved
access restrictions, disable ingress immediately.

Consider redeploying the previous tested image only
after confirming database schema compatibility.

Application image rollback does not reverse database
migrations or restore database contents.

The complete rollback procedure requires a dedicated
drill before it can be treated as a verified recovery
mechanism.

Do not delete the database, storage account, or
Container App as a troubleshooting step.

## Related

- [Azure deployment specification](../specs/azure-deployment.md)
- [ADR-0001](../adr/0001-containerized-azure-deployment.md)
- [Database connectivity recovery](azure-database-connectivity.md)
