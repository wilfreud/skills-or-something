---
tags: [skill-creator]
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

our platform team now requires every api to return errors as RFC 9457 problem+json, and to accept PATCH bodies sent as application/merge-patch+json. can you bring the bookings api in line? it isn't released yet so you can change the error format freely, but don't touch the successful responses. the frontend also wants to highlight the wrong form fields from a validation error, guests included, and to tell "room already booked" apart from other conflicts without matching on the text. we can't upgrade nest right now. `npm run build && npm start` (PORT env var) must keep working

Input files: package.json, tsconfig.json, src/main.ts, src/app.module.ts, src/bookings/booking.dto.ts, src/bookings/bookings.controller.ts, src/bookings/bookings.service.ts, src/bookings/staff.guard.ts
