# Kyro — Moderation

**Source:** specification Parts 15.10, 17.5–17.7; implementation plan §4.9, §8 (gaps 7, 15).
**Status:** M0 skeleton. No moderation code, endpoint or workflow exists yet. This document records the pipeline and rules from the specification. It invents no policy. **Policy to be completed before M4** (private beta): community standards, terms, privacy policy, copyright and child-safety procedures, suspension and appeal rules, and the human moderation workflow are M4 deliverables, not M0 claims.

## 1. What can be reported

Users must be able to report:

- Accounts.
- Posts.
- Comments.
- Loops.
- Strands.
- Spaces.
- Messages.

Reportable conduct (spec §17.5): harassment, hate, spam, impersonation, threats, sexual exploitation, child-safety violations, privacy violations, copyright complaints, other prohibited conduct.

Reporting exists in M1; the human workflow is M4. The M1 report schema already captures everything triage needs (reporter, target type + id, reason, context, status), so the M4 workflow does not have to retrofit data collection.

## 2. Moderation pipeline (spec §17.6)

Proposed pipeline:

1. Submission.
2. Validation and permission checks.
3. Automated safety checks where appropriate.
4. Risk assessment.
5. Publication, restricted distribution or review.
6. Human moderation when necessary.
7. Enforcement decision.
8. User notification where appropriate.
9. Appeal.
10. Audit record.

Automated moderation should assist human judgement rather than make every contextual decision without review.

## 3. Data model (planned)

See `docs/DATABASE.md` §6.7. The models land with their milestones:

- `Report` — M1: `reporterId`, `targetType` (`USER`, `POST`, `COMMENT`, `LOOP`, `STRAND`, `SPACE`, `MESSAGE`), `targetId`, `reason`, `context?`, `status`.
- `ModerationAction` — `reportId?`, `moderatorId`, `targetType`, `targetId`, `action`, `reason`.
- `ModerationAppeal` — `actionId`, `appellantId`, `status`.
- `UserRestriction` — `userId`, `type`, `reason`, `expiresAt?`, `createdById`.
- `AuditLog` — schema exists in M0 (append-only); moderation writes land with the Moderation domain.
- `LoopModerationRecord` — M2, append-only; Loop creators cannot delete moderation records.

## 4. API (planned)

- `POST /reports` — M1.
- `GET /moderation/reports`, `GET /moderation/reports/:id`, `POST /moderation/actions`, `POST /moderation/appeals` — M1/M4.

Administrative endpoints must be protected by strict role-based authorisation (spec §15.10). The role model (`USER`, `MODERATOR`, `ADMIN`) exists in the schema; the assignment procedure is defined in M1 (only by an existing admin, via a documented procedure). No user is an admin by default.

## 5. Rules that already apply

- Creator permissions must not override platform safety policies. Creators must not be able to prevent platform moderation or remove audit records of moderation decisions.
- Blocks are enforced in every read path (feed, search, Loops, messaging). Blocking a user must prevent future communication per platform policy.
- Deleting or hiding a Strand must not silently destroy unrelated branches, and attribution must be preserved.
- Loop lifecycle state is separate from participation permissions; restriction is a lifecycle state, not a deletion.
- A hidden frontend control is not a security boundary; all moderation and visibility decisions are enforced server-side.

## 6. Platform governance (to be prepared before launch)

Clear policies are required for: community standards; privacy; terms of service; copyright reporting; child safety; account suspension; appeals; data retention; user deletion; moderation transparency.

Legal requirements must be reviewed for Nigeria and each subsequent market before launch. Do not assume that compliance in one country automatically satisfies international obligations.

Age eligibility and child-safety requirements must be established in the launch policy and implemented in registration and moderation (decision D-14 — no age is set yet).

## 7. Known risk (recorded in the plan)

Moderation before scale: reporting exists in M1 but the human workflow is M4. A private beta with reports and no triage process is a risk. Mitigation: the M4 moderation workflow is a launch gate, not a nice-to-have, and the M1 report schema already captures everything triage needs.

## 8. User journey (spec Part 11, Journey G)

1. User opens content or profile options.
2. Selects Report.
3. Selects a reason.
4. Adds optional context.
5. Submits.
6. Receives confirmation.
7. Platform processes the report.
8. User can receive an enforcement or resolution notification where appropriate.
9. Appeals are available when applicable.

This journey does not exist yet; it is implemented across M1 (report submission) and M4 (processing, notification, appeals).
