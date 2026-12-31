# Recover Azure database connectivity

**Use when:** The application responds over HTTPS but
GET /api/health returns HTTP 503 with db:error.

**Last drilled:** Never as a scheduled drill.
The outbound IP mismatch recovery was exercised
successfully during initial staging deployment.

## Before you start

- Confirm Azure CLI authentication.
- Confirm access to the Container App and PostgreSQL server.
- Confirm the intended staging environment.
- Do not rotate credentials without evidence of a
  credential-related failure.
- Do not enable unrestricted database access.

Changing a firewall rule affects which network addresses
can connect to the database.

## Steps

### 1. Identify the resources

```bash
RG="your-resource-group"
APP="your-container-app"
DB="your-postgresql-server"
```

Replace the placeholders with approved resource names.

### 2. Check application status

```bash
az containerapp show \
  --name "$APP" \
  --resource-group "$RG" \
  --query '{Status:properties.provisioningState,Running:properties.runningStatus}' \
  -o json
```

### 3. Open the container shell

```bash
az containerapp exec \
  --name "$APP" \
  --resource-group "$RG" \
  --command /bin/sh
```

### 4. Verify database configuration

Inside the container, run:

```bash
node -e 'console.log("Database configured:", !!process.env.DATABASE_URL)'
```

If false, inspect the application's database secret
reference before changing network configuration.

Never print DATABASE_URL.

### Current staging network configuration

The staging application uses the Azure services firewall
rule to accommodate changing container outbound IP addresses.

This rule allows connections from Azure services across
subscriptions, not exclusively from ClickJournal.

Database authentication remains required. The application
uses a restricted database role instead of the database
administrator account.

This configuration is a temporary staging compromise.
Private networking or controlled outbound connectivity
should be evaluated before a production release.

Do not broaden firewall access further without approval.


### 5. Retrieve the observed outbound IP

Inside the container, run:

```bash
node -e 'fetch("https://api.ipify.org").then(r=>r.text()).then(console.log).catch(console.error)'
```

Record the observed IPv4 address.

This uses an external IP lookup service. The observed
address is not a guarantee of a permanent outbound IP
or the address used for every destination.

Exit the remote shell:

```bash
exit
```

### 6. Inspect PostgreSQL firewall rules

```bash
az postgres flexible-server firewall-rule list \
  --resource-group "$RG" \
  --server-name "$DB" \
  -o table
```

Compare the observed container outbound address with
the existing application firewall rule.

### 7. Update the individual application firewall rule

Only proceed when the observed IP differs and the
existing rule is dedicated to this staging application.

```bash
read -r 'EGRESS_IP?Enter the observed container IPv4 address: '
```

```bash
az postgres flexible-server firewall-rule update \
  --resource-group "$RG" \
  --server-name "$DB" \
  --name clickjournal-containerapp \
  --start-ip-address "$EGRESS_IP" \
  --end-ip-address "$EGRESS_IP" \
  -o table
```

Preserve unrelated firewall rules.

Do not add unrestricted IP ranges or enable access
from all Azure services.

### 8. Retest the health endpoint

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

If necessary, allow time for firewall propagation
before repeating the health check.

## Verify it worked

The health endpoint returns:

```text
HTTP 200
{"status":"ok","db":"ok"}
```

Confirm authenticated application access and verify
existing memories remain available.

Confirm the intended HTTPS ingress configuration remains
unchanged and protected endpoints require authentication.

## If this didn't work

Inspect PostgreSQL availability, secret references,
TLS configuration, and application diagnostics.

Do not repeatedly broaden firewall rules.

Escalate to the deployment maintainer if outbound IP
addresses continue changing or database connectivity
cannot be restored.

Stable outbound networking is required for reliable
deployment beyond the temporary staging arrangement.

## Related

- [Azure deployment specification](../specs/azure-deployment.md)
- [Azure deployment runbook](azure-deployment.md)
- [Database migrations](../specs/database/migrations.md)
