# Build Host Security Reference

This reference exists to prevent confusion between:

```text
security of the image
```

and:

```text
security of the host that builds/runs it
```

Do not automatically harden/reconfigure a production server during a normal container-image audit.

---

# 1. Identify build topology

Determine where builds happen:

```text
developer laptop
shared production server
dedicated build server
self-hosted CI runner
ephemeral hosted CI runner
rootless builder
remote builder
```

Record whether production also builds source.

Example:

```text
build/runtime isolation: shared host
```

---

# 2. Why production-as-builder matters

If the same server:

```text
pulls source
builds Docker image
runs production workload
```

then build execution and production runtime share a trust boundary.

Risks include:

- malicious/compromised build scripts
- unsafe Dockerfile `RUN`
- vulnerable builder/runtime
- Docker daemon exposure
- host mounts
- build secret leakage
- compromise of build cache
- privilege escalation paths involving Docker control

This does not mean the architecture is automatically compromised.

It means the blast radius can be larger.

---

# 3. Docker socket

Treat:

```text
/var/run/docker.sock
```

as highly privileged.

A container/process with effective control over the Docker daemon can often create privileged containers, mount host filesystems, or otherwise gain host-level influence.

Review:

- who owns/can access the socket
- users in `docker` group
- whether app containers mount it
- whether CI helpers mount it
- whether scanners are unnecessarily containerized with socket access

Prefer local scanner binaries when possible.

### Reference

- OWASP Docker Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html

---

# 4. Rootless Docker

Rootless Docker can reduce the consequences of daemon/runtime compromise by running Docker daemon and containers without host root privileges.

Do not automatically migrate a live host.

Before recommending:

- verify Docker support
- networking constraints
- storage driver behavior
- privileged-port requirements
- deployment platform compatibility
- Dokku/Dokploy compatibility where relevant
- operational impact

### Reference

- Docker rootless mode: https://docs.docker.com/engine/security/rootless/

---

# 5. Host patching

Container isolation depends on the host kernel and container runtime.

A broader production-security program should keep current:

- Linux kernel
- Docker Engine
- containerd
- runc
- BuildKit
- OS security updates

This skill may identify the issue, but full host patching belongs to a separate host-hardening workflow.

### Reference

- NIST SP 800-190: https://csrc.nist.gov/pubs/sp/800/190/final

---

# 6. Build secrets

Build credentials should not be persisted in:

- Dockerfile
- image layers
- build args
- final ENV
- committed files

Use supported BuildKit secrets/SSH mounts where required.

### Reference

- Docker build secrets: https://docs.docker.com/build/building/secrets/

---

# 7. Isolation maturity model

## Current / simple

```text
Git push
  ↓
production host
  ↓
pull source
  ↓
build
  ↓
run
```

Works, but build/runtime share a host.

## Better

```text
Git push
  ↓
ephemeral CI runner
  ↓
build + scan
  ↓
PASS
  ↓
production still builds
```

This gives an external security gate but does not remove production-build risk.

## Stronger separation

```text
Git push
  ↓
isolated builder
  ↓
build
  ↓
scan
  ↓
artifact/registry
  ↓
production pulls immutable image
```

This separates build and runtime trust boundaries.

A registry is not required for local audits; it becomes relevant to artifact promotion architecture.

---

# 8. Normal audit behavior

During a container-security audit, the agent MAY:

- inspect build topology
- inspect socket mounts/config
- inspect root/rootless status
- document shared-host risk
- recommend future isolation

It MUST NOT automatically:

- stop Docker
- reconfigure daemon JSON
- migrate rootless/rootful mode
- alter firewall
- alter SSH
- change kernel hardening
- change Dokku/Dokploy internals
- redesign deployment topology

Those require explicit authorization and a dedicated plan.
