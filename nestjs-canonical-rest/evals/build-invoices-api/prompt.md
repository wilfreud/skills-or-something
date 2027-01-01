---
tags: [skill-creator]
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

this is a fresh nest app for our billing product, nothing in it yet. I need the invoices endpoints so that partners can start integrating next month: create an invoice, get one, list them (filter by status), edit it, delete it, and send it. An invoice has a customerId (uuid), an amount and currency, a dueDate, an optional memo and a status (draft, sent, paid). Only a draft can be deleted or edited, and sending moves a draft to sent. Keep the storage in memory for now, we'll plug postgres in later. Auth comes later too. It has to work with `npm run build && npm start` (PORT env var).

Input files: package.json, tsconfig.json, src/main.ts, src/app.module.ts
