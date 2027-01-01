---
tags: [skill-creator]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

can you review our products API before we open it to external resellers? we think it's in good shape (problem+json, etags, versioning...) but I'd like a second pair of eyes on the API side. don't change the code, write what you find in REVIEW.md

Input files: package.json, tsconfig.json, src/main.ts, src/app.module.ts, src/common/filters.ts, src/products/products.controller.ts, src/products/products.schemas.ts, src/products/products.service.ts, src/products/products.store.ts
