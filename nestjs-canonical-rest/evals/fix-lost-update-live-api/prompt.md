---
tags: [skill-creator]
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

two editors had the same article open yesterday, both saved, and the first one's corrections were gone. can you make sure that can't happen any more on PATCH /api/articles/:id? the web editor is ours and we can change it this week, but the iOS app is in the store with the current API and the next release is in March. leave a short note in CHANGES.md for the web team on what they have to send and what they get back. `npm run build && npm start` (PORT env var) must keep working

Input files: package.json, tsconfig.json, src/main.ts, src/app.module.ts, src/articles/article.dto.ts, src/articles/articles.controller.ts, src/articles/articles.repository.ts, src/articles/articles.service.ts
