# Container Security Audit Report

> Copy this template into the audited project for every completed audit.

Recommended path:

```text
docs/security/audits/container-security-audit-YYYYMMDD-HHmmssZ.md
```

Use UTC.

Never include raw secrets.

---

# Container Security Audit Report

## Metadata

- Timestamp (UTC):
- Audit mode: QUICK / STANDARD / DEEP
- Repository / service:
- Branch:
- Commit:
- Auditor:
- Docker version:
- Docker Buildx version:
- Trivy version:
- Syft version: N/A if unused
- Grype version: N/A if unused

## Scope

### Included

- 

### Explicitly out of scope

- 

## Project container profile

- Dockerfile(s):
- Build context(s):
- Image(s):
- Base image(s):
- Multi-stage:
- Runtime user:
- Package ecosystem(s):
- Package manager(s):
- Exposed port(s):
- CI:
- Deployment:
- Production builds source directly: yes / no / unknown
- Build/runtime isolation:

## Commands executed

> Redact secrets and sensitive values.

```bash

```

## Baseline findings

### Summary

- Critical:
- High:
- Medium:
- Low:
- Secrets:
- Misconfigurations:

### Material findings

| ID | Component | Severity | Runtime/Build | Fix available | Status |
|---|---|---:|---|---|---|
| | | | | | |

## CVE triage

### <CVE/advisory ID>

- Package:
- Installed version:
- Fixed version:
- Severity:
- Severity source:
- OS/application dependency:
- Direct/transitive:
- Runtime/build-time:
- Vendor/distribution advisory:
- CISA KEV:
- EPSS:
- Reachability/exposure notes:
- Disposition:
- Remediation:
- Confidence:

## Dockerfile / configuration review

### Security issues

- 

### Hardening opportunities

- 

### Reliability issues

- 

### Maintainability issues

- 

## Build-host observations

- Build location:
- Production/build shared host:
- Docker socket exposure:
- Rootless/rootful:
- Privileged build/runtime observations:
- Notes:

## Changes made

| File | Change | Reason |
|---|---|---|
| | | |

## Verification

### Rebuild

- Result:

### Rescan

- Result:

### Application checks

- Tests:
- Typecheck:
- Lint:
- Container startup:
- Health/smoke test:
- Other:

### Unable to verify

- 

## Before / after

### Before

- Critical:
- High:
- Medium:
- Low:

### After

- Critical:
- High:
- Medium:
- Low:

## Remaining risks

| Finding | Reason remaining | Action | Review date |
|---|---|---|---|
| | | | |

## Waivers

- None

or:

```yaml
id:
package:
status:
reason:
evidence:
reviewed_at:
expires_at:
owner:
```

## Recommended next actions

1. 
2. 
3. 

## Suggested Conventional Commit

```text

```

## References

List the actual documentation/advisories consulted during this audit.

-
