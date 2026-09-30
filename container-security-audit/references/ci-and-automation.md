# CI and Automation Reference

The core container-security audit must work locally.

CI is an optional repeatability layer.

---

# 1. No registry required

A valid CI workflow:

```text
checkout
  ↓
build local temporary image
  ↓
scan
  ↓
pass/fail
  ↓
discard image
```

You do not need GCR, ECR, GHCR, or Docker Hub merely to scan.

---

# 2. Minimal security gate

A simple gate may use:

```bash
trivy image --severity HIGH,CRITICAL --exit-code 1 <image>
```

Do not enable hard failure before:

- establishing baseline
- reviewing unfixed vulnerabilities
- documenting waivers
- verifying scanner behavior

Otherwise the pipeline may become permanently red.

### Reference

- Trivy image command: https://trivy.dev/docs/latest/references/configuration/cli/trivy_image/

---

# 3. Local developer entrypoint

Prefer the project's existing task runner.

Examples:

```text
make security-audit
bun run security:audit
npm run security:audit
./scripts/security/container-audit.sh
task security:audit
```

Do not introduce a new task framework only for this skill.

The wrapper should typically:

```text
check required tools
  ↓
build image
  ↓
run focused scan
  ↓
return meaningful exit code
```

The full LLM-driven audit remains richer because it includes triage/remediation/reporting.

---

# 4. GitHub Actions

A future GitHub Actions workflow can:

```text
checkout
setup Docker/Buildx
build temporary image
run Trivy
fail on policy
discard image
```

Do not require image push unless the deployment model needs it.

When generating workflow YAML:

- use current official action versions
- pin action versions appropriately
- avoid unnecessary write permissions
- use least-privilege `permissions:`
- avoid exposing repository secrets to untrusted PR code

### References

- GitHub Actions security hardening: https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions
- Docker GitHub Actions docs: https://docs.docker.com/build/ci/github-actions/

---

# 5. GitLab CI

Equivalent flow:

```text
checkout
build
scan
gate
discard
```

If Docker-in-Docker or privileged runners are considered, explicitly document the trust/security implications.

Prefer isolated runners and least privilege.

### Reference

- GitLab CI/CD security: https://docs.gitlab.com/ci/security/

---

# 6. Scheduled rescanning

An image can become newly vulnerable after release.

If the project has stable release images, consider periodic rescans.

Possible patterns:

```text
daily/weekly CI scan of production image
registry-native rescanning
scheduled local/server job
```

Do not create recurring infrastructure unless the user asks for it.

### References

- Docker build best practices: https://docs.docker.com/build/building/best-practices/
- NIST SP 800-190: https://csrc.nist.gov/pubs/sp/800/190/final

---

# 7. Stronger deployment architecture

Longer-term pattern:

```text
source
  ↓
isolated builder
  ↓
build
  ↓
scan
  ↓
sign/provenance if used
  ↓
artifact/registry
  ↓
production pulls immutable image
```

This is an architecture option, not a mandatory part of a local audit.
