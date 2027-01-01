# Skills Collection

A personal collection of agent skills I needed and formalized the way I wanted.

> **Token Optimization**: I always use [caveman](https://github.com/JuliusBrussee/caveman) to cut token consumption.

Free to use, free to contribute.

---

## Skills Overview

| Skill | Technical Name | Domain | Description |
|---|---|---|---|
| [Anime.js](./animejs/) | `animejs` | UI Animation & Frontend | Building, optimizing, and debugging animations, timelines, timers, layout transitions, and WAAPI with Anime.js in React/Next.js. |
| [Container Security Audit](./container-security-audit/) | `container-security-audit` | Container Security & DevSecOps | Reusable, language-agnostic Docker/OCI container security audit, vulnerability scanning (CVE triage), hardening, and remediation workflow for local dev or CI. |
| [Defensive Programming](./defensive-programming/) | `tiger-style` | Reliability & Systems | Assertion-heavy defensive coding style based on TigerBeetle's TigerStyle, NASA/JPL Power of Ten, and negative-space programming. |
| [Fast Video Render](./fast-video-render/) | `fast-video-render` | Video & Performance | Speeding up video renders (Remotion, ffmpeg, frame-by-frame exports) with techniques chosen for the machine: Apple Silicon, NVIDIA, Intel or AMD GPU, server without a GPU, container, or cloud. |
| [NestJS Canonical REST](./nestjs-canonical-rest/) | `nestjs-canonical-rest` | Backend & API Design | Designing, building, and reviewing NestJS REST APIs that follow the HTTP RFCs (9110, 9457) and the current official NestJS conventions, with tested templates and an OpenAPI checker. |
| [Next.js Security Review](./nextjs-security-review/) | `nextjs-security-review` | Web Security | Auditing Next.js (App & Pages Router) for RSC data exposure, Server Actions authorization/IDOR, proxy/middleware bypasses, SSRF, and CVE tracking. |
| [Page Tour Builder](./page-tour-builder/) | `page-tour-builder` | Onboarding & UX | Building a short, plain-language, bilingual (French/English) guided tour for one page of any web app, from a full feature audit to working code. |
| [React Security Review](./react-security-review/) | `react-security-review` | Frontend Security | Auditing React code against OWASP Top 10:2025: XSS prevention (HTML, attributes, URLs), dangerous sinks, SSR/hydration, and CSP. |
| [React Flow](./reactflow/) | `reactflow` | Graph & Canvas Visualization | Architecture, typing, and manipulation of interactive node-edge diagrams with `@xyflow/react`. |
| [Spec-Locked TDD](./spec-locked-tdd/) | `spec-locked-tdd` | Testing & Development Workflow | Driving behavior changes through Red/Green/Refactor while locking the specification and test oracle against silent weakening. |
| [Structural Refactor](./structural-refactor/) | `structural-refactor` | Code Architecture & Maintenance | Auditing and behavior-preserving refactoring of structural hotspots using semantic boundaries, coupling, and verification risk rather than line-count targets. |
| [WhatsApp Cloud API](./whatsapp-cloud-api/) | `whatsapp-cloud-api` | Integrations & API | Use this skill when writing, editing, reviewing, or debugging integrations with Meta WhatsApp Cloud API or WhatsApp Business Platform. |
| [WhatsApp Flows JSON](./whatsapp-flows-json/) | `whatsapp-flows-json` | Integrations & API | Designing, reviewing, and integrating Meta WhatsApp Flows and Flow JSON, including endpoint encryption and validation. |

---

## Structure

Each skill directory follows a consistent layout:

```text
<skill-name>/
├── SKILL.md                 # Main instructions, operational workflows, and YAML metadata
├── references/              # In-depth technical guides, cheat sheets, and documentation maps
├── assets/                  # (Optional) Reusable templates and supporting artifacts
├── scripts/                 # (Optional) Deterministic analysis helpers
├── evals/                   # (Optional) Routing and behavioral evaluation cases
└── agents/                  # (Optional) Agent interface and prompt configurations
```

- **`SKILL.md`**: Defines activation triggers, implementation guidelines, step-by-step workflows, and operational constraints.
- **`references/`**: Topic-specific reference documents loaded on demand to prevent context bloat.
- **`assets/`**: Optional templates or artifacts that the skill can reuse in generated work.
- **`scripts/`**: Optional deterministic helpers for mechanical analysis; the agent interprets their output.
- **`evals/`**: Optional positive, negative, and adversarial cases used to verify routing and behavior.
- **`agents/`**: Optional UI/agent metadata and default prompts.

---

## Skills Summary

### 1. [Anime.js](./animejs/)
- **Focus**: Performant and accessible UI animations for modern web stacks (React, Next.js Client Components).
- **Key points**:
  - `prefers-reduced-motion` compliance and compositor-first properties (`transform`, `opacity`).
  - Strict lifecycle cleanup with `createScope()` and `scope.revert()`.
  - Fresh documentation verification workflow against official Anime.js docs.
- **References**: `doc-map.md`, `api-patterns.md`, `react-nextjs.md`, `optimization.md`.

### 2. [Container Security Audit](./container-security-audit/)
- **Focus**: Language-agnostic Docker/OCI container security audit, vulnerability scanning, hardening, and verification for local development or CI.
- **Key points**:
  - Full audit lifecycle: discovery, static scan, image scan, CVE triage, hardening remediation, rescan, verification, and timestamped reporting.
  - Multi-layer hardening: base image minimalization, non-root user enforcement, read-only root filesystems, drop capabilities, and build-host risk review.
  - Integration with security tooling: Trivy, Grype, Syft (SBOM), Docker Scout, and Hadolint.
  - Non-destructive, verification-backed remediation with strict Conventional Commit output.
- **References**: `tooling.md`, `cve-triage.md`, `container-hardening.md`, `build-host-security.md`, `ci-and-automation.md`, `audit-report.md`.

### 3. [Defensive Programming (TigerStyle)](./defensive-programming/)
- **Focus**: Safety-critical, assertion-dense code that fails loudly at the first sign of corruption rather than continuing silently.
- **Key points**:
  - **Negative-space programming**: Explicitly assert conditions that must *never* happen.
  - **Bounded execution**: Fixed bounds on loops, no unbounded recursion.
  - **Assertion density**: Minimum of 2 assertions per function (preconditions, postconditions, invariants).
  - Short functions (< 70 lines) and explicit error handling on all return values.
- **References**: `power-of-ten.md` (NASA/JPL), `tiger-style-guide.md` (TigerBeetle), `negative-space-programming.md`.

### 4. [Fast Video Render](./fast-video-render/)
- **Focus**: Making a video render faster on the machine at hand, starting with the cheapest technique that treats the slowest step.
- **Key points**:
  - Read-only machine check: cores really available, power mode, GPU, and the H.264 encoders that actually work.
  - Finds the slow step (read, draw, move, compress, write) before changing anything.
  - Climbs from settings, to the film itself, to several machines, to a renderer without a browser, and stops when it is fast enough.
  - Compares every image with a reference, and reports what got worse as well as what got faster.
- **Measured**: on one MacBook Pro M5 only. ×1.5 with Remotion settings alone; ×110 on two films with motion blur and ×39 on one without, using a custom renderer whose code is not included. Not necessarily worth copying: the case study gives conditions and price. Advice for other machines comes from documentation and general knowledge, and is not measured.
- **References**: `apple-silicon.md`, `other-machines.md`, `own-renderer.md`, `case-study.md`.

### 5. [NestJS Canonical REST](./nestjs-canonical-rest/)
- **Focus**: One consistent, standards-based answer to each REST design question in a NestJS project.
- **Key points**:
  - Clear order when sources disagree: the project's published contract, RFC MUSTs, the current NestJS docs, then Zalando, Google AIP, and Microsoft.
  - Every error as RFC 9457 `application/problem+json`, derived from Nest's own `errorCode`.
  - Cursor pages, atomic version checks against lost updates, ETag and `If-Match`, idempotency keys, and deprecation.
  - Templates run on Nest 12 with the Express, Fastify, and Node adapters, and a class-validator fallback for Nest 11.
  - Standard-library Python checker for OpenAPI documents.
- **References**: `nestjs-implementation.md`, `http-semantics.md`, `resource-design.md`, `problem-details.md`, `collections.md`, `concurrency-and-retries.md`, `evolution.md`, `rulebook-conflicts.md`, `json-api-profile.md`, `sources.md`.

### 6. [Next.js Security Review](./nextjs-security-review/)
- **Focus**: Security review and auditing for Next.js App Router and Pages Router.
- **Key points**:
  - Prevent accidental data leaks across RSC / `"use client"` prop boundaries.
  - Mandatory authentication and authorization (IDOR) checks inside every Server Action.
  - Hardening `proxy.ts` / `middleware.ts` matchers and preventing SSRF in `rewrites()`/`redirects()`.
  - Tracking known CVEs (RCE, RSC DoS, middleware bypasses).
- **References**: `data-exposure-rsc.md`, `server-actions-security.md`, `known-cves-and-middleware.md`, `nodejs-hardening.md`, `sources.md`.

### 7. [Page Tour Builder](./page-tour-builder/)
- **Focus**: Turning one page of a web app into a short guided tour that a first-time user can follow and finish, including people who read slowly or are not comfortable with technology.
- **Key points**:
  - Audits every feature on the page first, from the source and from the rendered DOM.
  - Asks the user which features matter for the business, then locks goals and invariants in a written brief before any code.
  - Plain-language copy in French and English, checked by a script along with feature coverage, targets, and tour length.
  - Includes a dependency-free tour player, for projects that have no tour library.
- **References**: `audit-checklist.md`, `business-questions.md`, `tour-principles.md`, `plain-language.md`, `implementation.md`.

### 8. [React Security Review](./react-security-review/)
- **Focus**: Frontend security auditing aligned with OWASP Top 10:2025.
- **Key points**:
  - Detection of dangerous sinks: `dangerouslySetInnerHTML`, `innerHTML`, `javascript:` URLs, `eval`.
  - Client-side access control issues, exposed secrets, and third-party script integrity.
  - Sanitization practices (DOMPurify), SSR/hydration safety, and Content Security Policy (CSP).
- **References**: `xss-prevention.md`, `owasp-top10-2025-react.md`, `sources.md`.

### 9. [React Flow](./reactflow/)
- **Focus**: Building and maintaining node-edge canvases using `@xyflow/react`.
- **Key points**:
  - Separation of business domain truth from canvas visual state.
  - Strict generic typing (`Node<Data>`, `Edge<Data>`).
  - Graph invariant validation (preventing cycles, invalid connections, self-edges).
  - Performance optimization for large-scale graphs.
- **References**: `doc-map.md`, `implementation-checklist.md`.

### 10. [Spec-Locked TDD](./spec-locked-tdd/)
- **Focus**: Feature development and regression fixing through a specification-locked Red/Green/Refactor workflow.
- **Key points**:
  - Shapes observable behavior, invariants, forbidden states, and failure semantics before implementation.
  - Requires a meaningful RED result before production changes and protects the test oracle during GREEN.
  - Selects unit, property, integration, contract, E2E, and mutation tests according to risk rather than fixed ratios.
  - Includes a deterministic hash-lock helper and an explicit protocol for legitimate specification revisions.
- **References**: `test-strategy.md`, `workflow-examples.md`, `agent-failure-modes.md`, `defensive-programming-integration.md`, `reading-list.md`.

### 11. [Structural Refactor](./structural-refactor/)
- **Focus**: Diagnose and improve structural degradation while preserving observable behavior and avoiding arbitrary file splitting.
- **Key points**:
  - Two explicit modes: read-only **audit** and verified, behavior-preserving **refactor**.
  - LOC is a triage signal, never a refactoring verdict; decisions combine structural, semantic, evolutionary, and verification-risk evidence.
  - Recommends `LEAVE`, `WATCH`, or `REFACTOR`, and can identify over-fragmentation worth merging.
  - Includes deterministic repository inventory and Git temporal-coupling helpers, plus routing and adversarial evaluations.
- **References**: `hotspot-signals.md`, `decision-model.md`, `refactoring-protocol.md`, `evidence.md`.

### 12. [WhatsApp Cloud API](./whatsapp-cloud-api/)
- **Focus**: Framework-agnostic rules for Meta WhatsApp Cloud API integrations.
- **Key points**:
  - Required doc freshness workflow to fetch current Meta docs before changing behavior.
  - Integration shape separating route/controller, service/client, and business layer.
  - Config baseline avoiding hardcoded access tokens and phone number IDs.
- **References**: `doc-map.md`, `messages-api.md`, `templates-media-calling.md`, `webhooks-and-errors.md`.

### 13. [WhatsApp Flows JSON](./whatsapp-flows-json/)
- **Focus**: Framework-agnostic rules for WhatsApp Flows JSON design, validation, and endpoint integration.
- **Key points**:
  - Strict adherence to official Meta Flow JSON versions and component limits.
  - Clear separation between static and endpoint-powered Flows (Data API).
  - Validation of screen IDs, routing, terminal screens, and dynamic data schemas.
- **References**: `doc-map.md`, `flow-json-structure.md`, `components.md`, `sending-and-api.md`, `endpoint-security.md`.

---

## Usage

### Antigravity
- **Project-level**: Place the skill directory in `.agents/skills/<skill-name>/` in your repository root.
- **Global-level**: Place the skill directory in `~/.gemini/config/skills/<skill-name>/`.

### Other AI Assistants (Claude Code, Cursor, Copilot, etc.)
- Reference the relevant `SKILL.md` directly or include the skill folder in your project's custom rules (`.cursorrules`, `CLAUDE.md`, system prompts).

---

## Contributing & License

Free to use, free to contribute. Feel free to open issues, submit pull requests, or adapt these skills to your own workflow.
