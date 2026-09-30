# Container Hardening Reference

Use this file when reviewing Dockerfiles, final images, and container runtime assumptions.

---

# 1. Base image

Check:

- maintained upstream?
- supported OS/runtime?
- EOL?
- `latest` tag?
- intentional version pin?
- digest pin?
- update process exists?
- image unnecessarily large?
- official/minimal variant available?
- native compatibility constraints?

Do not enforce:

```text
Alpine good
Debian bad
Distroless always best
```

Security depends on maintenance, patching, compatibility, provenance, and runtime exposure.

### Reference

- Docker build best practices: https://docs.docker.com/build/building/best-practices/

---

# 2. Mutable tags vs digest pinning

Tradeoff:

```text
tag
→ easier to receive updated image contents
→ weaker reproducibility
```

```text
digest
→ strong reproducibility
→ requires deliberate update process
```

Neither is universally correct.

Document the project's update strategy.

---

# 3. Multi-stage builds

Use multi-stage builds when build-only tooling can be removed from runtime.

Potential benefits:

- smaller image
- fewer packages
- lower attack surface
- less debug tooling in prod
- fewer CVE matches

Do not introduce complexity with no meaningful gain.

---

# 4. Runtime user

Check final stage `USER`.

If root is unnecessary, prefer non-root.

Before changing:

- writable paths
- file ownership
- low-numbered ports
- temp directories
- framework assumptions
- startup scripts

A broken service is not a successful hardening change.

### References

- OWASP Docker Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html
- AWS container security guidance: https://docs.aws.amazon.com/AmazonECS/latest/developerguide/security-tasks-containers.html

---

# 5. Package installation

Review:

- unnecessary OS packages
- package-manager cache
- compilers left in final image
- Git/curl/debug tools in runtime
- unsupported repositories
- unverified remote binaries
- `curl | sh`
- missing checksum/signature verification

Do not add blanket package upgrades solely to manipulate scan counts.

Often a refreshed maintained base image is cleaner.

---

# 6. COPY / ADD / build context

Check:

- `COPY . .`
- `.dockerignore`
- local secrets entering build context
- `.git`
- test artifacts
- build outputs
- editor files
- service-account files
- private keys
- dev-only dependencies
- ownership

Prefer `COPY` when archive extraction/remote `ADD` behavior is unnecessary.

### Reference

- Docker build best practices: https://docs.docker.com/build/building/best-practices/

---

# 7. Secrets

Do not place secrets in:

```dockerfile
ARG SECRET
ENV SECRET=...
```

for build-time credentials.

Use supported BuildKit secret/SSH mounts when necessary.

Example concept:

```bash
docker buildx build --secret id=TOKEN,env=TOKEN .
```

Verify current syntax.

### References

- Docker build secrets: https://docs.docker.com/build/building/secrets/
- SecretsUsedInArgOrEnv check: https://docs.docker.com/reference/build-checks/secrets-used-in-arg-or-env/

---

# 8. Entrypoint and CMD

Prefer exec/JSON form where appropriate:

```dockerfile
CMD ["program", "arg"]
```

This usually gives clearer signal behavior than shell form.

Do not modify entrypoint semantics without testing.

---

# 9. Health checks

Missing `HEALTHCHECK` is not automatically a vulnerability.

Classify it as reliability/operability when relevant to deployment.

Do not cargo-cult health checks into platforms that already provide better health probing.

---

# 10. Capabilities and privilege

If deployment configuration is available, review:

- `privileged: true`
- `cap_add`
- `cap_drop`
- host PID namespace
- host network
- devices
- host filesystem mounts
- Docker socket
- writable root filesystem

Do not blindly drop capabilities without understanding workload requirements.

---

# 11. Distroless/minimal images

Potential advantages:

- smaller runtime contents
- reduced tooling
- lower attack surface
- less scanner noise

Potential downsides:

- harder debugging
- no shell/package manager
- missing utilities
- libc/runtime mismatch
- native dependency issues

Before migrating:

1. verify supported runtime
2. verify ABI/libc needs
3. verify CA certificates
4. verify timezone behavior
5. verify non-root behavior
6. verify startup
7. run application checks

Do not migrate solely because the scanner shows fewer findings.

### References

- Google Distroless: https://github.com/GoogleContainerTools/distroless
- Distroless base docs: https://github.com/GoogleContainerTools/distroless/blob/main/base/README.md

---

# 12. Finding classification

Use:

```text
SECURITY ISSUE
HARDENING OPPORTUNITY
RELIABILITY ISSUE
MAINTAINABILITY ISSUE
INFORMATIONAL
```

Examples:

```text
real leaked credential → SECURITY ISSUE
container runs as root unnecessarily → HARDENING OPPORTUNITY / SECURITY ISSUE depending exposure
missing HEALTHCHECK → RELIABILITY ISSUE
non-idiomatic Dockerfile formatting → MAINTAINABILITY
base image digest info → INFORMATIONAL
```

Be precise.
