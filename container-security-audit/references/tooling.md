# Tooling Reference

Read this file before choosing/installing/running container-security tools.

---

# 1. Default tool strategy

Use the smallest useful toolset.

Default:

```text
Trivy
```

Add:

```text
Docker Build checks
```

when supported.

Add:

```text
Syft
```

when an explicit SBOM is useful.

Add:

```text
Grype
```

when a second vulnerability scanner is justified.

Do not run every tool merely because it exists.

---

# 2. Trivy

Trivy is the default because one CLI can inspect:

- container images
- local filesystems/repositories
- OS packages
- application dependencies
- known vulnerabilities
- secrets
- misconfigurations
- SBOMs

Typical commands:

```bash
trivy --version
trivy fs --scanners vuln,misconfig,secret .
trivy image <image>
trivy image --severity HIGH,CRITICAL <image>
trivy image --severity HIGH,CRITICAL --ignore-unfixed <image>
```

Before using flags in a real audit, verify them against:

```bash
trivy --help
trivy image --help
trivy fs --help
```

and current official documentation.

### References

- Trivy CLI: https://trivy.dev/docs/latest/references/configuration/cli/trivy/
- Filesystem scanning: https://trivy.dev/docs/latest/target/filesystem/
- Vulnerability scanning: https://trivy.dev/docs/latest/scanner/vulnerability/
- Secret scanning: https://trivy.dev/docs/latest/guide/scanner/secret/
- Misconfiguration scanning: https://trivy.dev/docs/latest/scanner/misconfiguration/
- Installation: https://trivy.dev/docs/latest/getting-started/installation/

---

# 3. Docker Build checks

When supported:

```bash
docker build --check .
```

For another Dockerfile:

```bash
docker build --check -f path/to/Dockerfile <context>
```

These checks catch Dockerfile/build issues.

They are not a CVE scanner.

Classify output properly:

```text
security
reliability
maintainability
style
```

### References

- Docker Build checks: https://docs.docker.com/reference/build-checks/
- Checking build configuration: https://docs.docker.com/build/checks/

---

# 4. Syft

Use Syft when you need a persistent SBOM.

Examples:

```bash
syft <image>
syft <image> -o cyclonedx-json
syft <image> -o spdx-json
```

Use cases:

- inventory
- compliance
- artifact comparison
- feed another scanner
- supply-chain workflows

Do not automatically commit large generated SBOMs unless the project expects them.

### References

- Syft docs: https://oss.anchore.com/docs/guides/sbom/
- Getting started: https://oss.anchore.com/docs/guides/sbom/getting-started/
- CLI reference: https://oss.anchore.com/docs/reference/syft/cli/

---

# 5. Grype

Grype can scan:

- images
- filesystems
- SBOMs

Use it when:

- confirming a serious finding
- scanner disagreement matters
- DEEP mode is requested
- the project already standardizes on Anchore tooling

Typical pattern:

```bash
grype <image>
```

Verify current syntax first.

### References

- Grype docs: https://oss.anchore.com/docs/guides/vulnerability/
- Getting started: https://oss.anchore.com/docs/guides/vulnerability/getting-started/

---

# 6. Installation rules

Do not silently mutate the developer machine.

If a tool is missing:

1. detect OS
2. fetch current official installation guidance
3. prefer package manager or signed release artifact
4. show/install only what is necessary
5. avoid unverified `curl | sh`

On macOS, Trivy currently supports Homebrew, e.g.:

```bash
brew install trivy
```

Verify official docs at execution time.

---

# 7. Local-only operation

The core workflow must work locally.

It must not require:

- paid scanners
- cloud registries
- remote CI
- remote builders

Typical local flow:

```bash
trivy fs --scanners vuln,misconfig,secret .
docker build -t project:security-audit .
trivy image project:security-audit
trivy image --severity HIGH,CRITICAL project:security-audit
```

---

# 8. Exit codes

Trivy supports configurable exit codes for gates.

Example:

```bash
trivy image --severity HIGH,CRITICAL --exit-code 1 <image>
```

Do not impose this before establishing:

- current baseline
- accepted findings
- unfixed vulnerabilities
- waiver policy

Otherwise CI can become permanently blocked.

### Reference

- Trivy image command: https://trivy.dev/docs/latest/references/configuration/cli/trivy_image/
