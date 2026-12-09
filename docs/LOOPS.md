# Kyro — Loops

**Source:** specification Part 4; implementation plan §4.5, §5.3.
**Status:** M2 scope. **Not implemented.** No Loop code, endpoint, table or screen exists in M0. This document states the product requirements that M2 must implement, so the design is not invented at build time.

## 1. Definition

Kyro Loops are the signature product feature. A Loop is a living collaborative social experience initiated by a user and expanded through contributions from other users.

A Loop can begin as a question, idea, challenge, discussion, creative project, poll, image, video or proposal. Other users contribute directly or create new branches that develop independent directions. Contributions can reference, remix or combine existing contributions. A Loop can eventually produce an outcome, conclusion, answer, completed challenge or collaborative creation.

The defining principle: a Loop is not merely a conversation. It is a social experience that can evolve.

A Loop must never be treated as an ordinary post with an unusually large comment section, and must never be simplified into a flat discussion thread. See `docs/WEAVE.md` for the engine that enforces this.

## 2. Example

A user starts a Loop: "What would you build if you had $10,000 and six months?"

- One person proposes an education platform.
- Another branches from that proposal and suggests a different business model.
- Someone else develops a technical architecture.
- Another contributor references both ideas and combines them.
- The creator records the final community proposal.

The result is a connected structure of contributions instead of a flat list of comments.

## 3. Lifecycle

States: **Draft, Active, Paused, Resolved, Archived, Restricted.**

A Loop's lifecycle state must be separate from its participation permissions. For example, a resolved Loop may remain readable and may allow further discussion if the creator permits it. The system must not automatically treat resolution as permanent deletion or lockout.

**Release note (plan §8, contradiction 2):** the lifecycle state machine, including `resolve`, ships in M2. Release 3 adds the outcome recording/sharing UX around resolution. The `LoopOutcome` model is built in M2 with the state machine; its richer UI follows in M3.

## 4. Creating a Loop

Required or configurable fields:

- Title.
- Prompt or description.
- Category.
- Optional cover image.
- Optional attachments.
- Participation permissions.
- Visibility.
- Optional contribution guidelines.
- Optional closing or review date.

Supported initial Loop types: Question, Discussion, Challenge, Creative project, Poll, Proposal, Personal experience, Media-led discussion.

The first-time creation process must take less than one minute for a familiar user.

## 5. Participation

Users should be able to:

- Read the original prompt.
- Browse existing contributions.
- Reply directly.
- Branch from a contribution.
- Remix an existing contribution, when supported.
- Reference another contribution.
- Follow a Loop.
- React to contributions.
- Share a Loop.
- Receive updates.
- Report inappropriate contributions.

Each contribution must preserve author attribution and its position in the Loop. Attribution is never rewritten — deletion hides a Strand, it does not reassign it.

## 6. Permissions

Loop creators should be able to select participation rules:

- Anyone can contribute.
- Followers can contribute.
- Invited users only.
- Contributions require approval.
- Specific branches can be locked.
- Loop can be paused.
- Loop can be resolved.
- Loop can be archived.

Creator permissions must not override platform safety policies. Creators must not be able to prevent platform moderation or remove audit records of moderation decisions.

## 7. Views

Every Loop must have two complementary navigation experiences.

### 7.1 Conversation View (default on mobile)

The familiar chronological view: easy to read on mobile; contributions grouped logically; replies and branches clearly identified; easy navigation between parent and child contributions; minimal cognitive overhead.

### 7.2 Weave View

A visual representation of the Loop's connected contribution structure: pan and zoom; collapse and expand branches; navigate to a contribution; highlight parent relationships; display cross-references and merges; clear navigation back to the conversation view.

The Weave View must not be a mandatory interaction model. It must remain performant and usable on mobile screens. A large Loop must not render every node simultaneously if doing so damages performance — use progressive loading, collapsed branches and virtualisation where appropriate.

## 8. Notifications

Notify users about meaningful activity: new direct contribution; reply to their contribution; mention; contribution approval or rejection; new activity in a subscribed Loop; branch activity (subject to notification preferences); resolution; moderation action affecting their contribution. Notification preferences must prevent excessive noise.

## 9. Analytics (for creators)

Views, participants, contributions, branch count, active contributors, reactions, shares, resolution status. Advanced creator analytics follow after the initial launch.

## 10. Data model (planned, M2)

See `docs/DATABASE.md` §6.3. The models are `Loop`, `Strand`, `StrandEdge`, `LoopParticipant`, `LoopSubscription`, `LoopReaction`, `LoopOutcome`, `LoopInvitation`, `LoopModerationRecord`. Key rules:

- `Loop.participation`: `ANYONE`, `FOLLOWERS`, `INVITED`, `APPROVAL_REQUIRED`.
- `Loop.status`: `DRAFT`, `ACTIVE`, `PAUSED`, `RESOLVED`, `ARCHIVED`, `RESTRICTED`.
- A Loop may have at most one current outcome; superseding creates a new row and marks the old one superseded, never rewrites history.
- `LoopModerationRecord` is append-only; creators cannot delete moderation records.

## 11. API (planned, M2)

`POST /loops`, `GET /loops`, `GET /loops/:id`, `PATCH /loops/:id`, `DELETE /loops/:id`, `POST /loops/:id/participate`, `GET /loops/:id/participants`, `POST /loops/:id/subscribe`, `DELETE /loops/:id/subscribe`, `POST /loops/:id/invitations`, `POST /loops/:id/resolve`, `POST /loops/:id/pause`, `POST /loops/:id/archive`. Strand and Weave endpoints are in `docs/WEAVE.md` §6.

## 12. Module boundary

`Loops` owns Loop lifecycle and participation policy. `Weave` owns Strand structure and relationships. Neither module imports the other's write service (see `docs/ARCHITECTURE.md` §3.3).

## 13. Acceptance criteria (M2, spec Part 25)

Strands preserve attribution; invalid relationships are rejected; the parent hierarchy cannot contain invalid cycles; concurrent writes do not corrupt structure; graph retrieval is bounded and paginated; critical integrity tests pass.

## 14. Launch rule

Releases 1 and 2 are one coherent public launch programme. The social foundation may be built first internally, but Kyro is not publicly launched as a Loops-powered network without Loops. No public launch work is scheduled before M2 is verified.
