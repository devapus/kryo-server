# Kyro — Weave Engine

**Source:** specification Part 5; implementation plan §4.5, §5.3.
**Status:** M2 scope. **Not implemented.** No Strand, StrandEdge or Weave code, endpoint or table exists in M0. This document states the engine requirements that M2 must implement.

## 1. Definition

Weave is the underlying relationship and structural engine that powers Kyro Loops.

- **Kyro Loops** is the user-facing feature.
- **Weave** is the domain responsible for connecting contributions and maintaining their relationships.

Do not confuse the two.

## 2. Terminology

| Term    | Meaning                                   |
| ------- | ----------------------------------------- |
| Loop    | The collaborative experience.             |
| Strand  | An individual contribution.               |
| Branch  | A new direction developed from a Strand.  |
| Weave   | The connected structure of contributions. |
| Merge   | Combining related branches or ideas.      |
| Resolve | Recording an outcome.                     |
| Looper  | A participant.                            |
| Looping | Participating in a Loop.                  |

These terms should be validated through UX testing before all UI copy is finalised.

## 3. Contribution (Strand) types

Initial supported types: Text, Image, Video, Poll, Question, Link, Proposal, Outcome.

Future types: Audio, Remix, Collaborative media, Rich interactive content.

Video Strands ship when media infrastructure is ready (M2, per Release 2); the initial Weave work is text and image Strands.

## 4. Strand relationships

A Strand may relate to another Strand as:

- Direct reply.
- Branch continuation.
- Inspiration.
- Remix.
- Merge.
- Reference.

The relationship model must distinguish hierarchical parent relationships from cross-references. Do not use one ambiguous parent field to represent every type of relationship.

In the planned data model (`StrandEdge.kind`): `REPLY`, `BRANCH`, `REFERENCE`, `INSPIRATION`, `REMIX`, `MERGE_SOURCE`.

- **Hierarchical kinds** (`REPLY`, `BRANCH`) must stay inside one Loop and be acyclic.
- **Cross-reference kinds** (`REFERENCE`, `MERGE_SOURCE`) are stored separately and never confused with the parent hierarchy. Cross-Loop references must be explicit and permission-checked.

## 5. Structural requirements

The Weave engine must enforce all of the following (spec §5.5):

1. Every Strand belongs to a valid Loop.
2. Every Strand has a valid author or explicitly defined system identity.
3. Parent references must point to existing Strands.
4. Normal parent-child relationships must remain inside the same Loop.
5. Cross-Loop references must be explicit and permission-checked.
6. Hierarchical relationships must not contain invalid cycles.
7. Cross-reference relationships must be represented separately.
8. Deleting or hiding a Strand must not silently destroy unrelated branches.
9. Attribution must be preserved according to privacy and deletion policy.
10. Merge operations must retain source references.
11. Visibility and contribution permissions must be checked on every relevant operation.
12. Concurrent writes must not corrupt graph structure.
13. Pagination must work for large contribution collections.
14. The system must support large Loops without loading the entire graph into memory.

## 6. Data model (planned, M2)

See `docs/DATABASE.md` §6.3. The model is relational, not a JSON document:

- `Strand`: `loopId`, `authorId`, type (`TEXT`, `IMAGE`, `VIDEO`, `POLL`, `QUESTION`, `LINK`, `PROPOSAL`, `OUTCOME`), `body?`, `mediaAssetId?`, status (`VISIBLE`, `HIDDEN_BY_MODERATION`, `DELETED`), `deletedAt?`. Index on `(loopId, createdAt)`. Attribution is never rewritten — deletion hides, it does not reassign.
- `StrandEdge`: `fromStrandId`, `toStrandId`, kind (`REPLY`, `BRANCH`, `REFERENCE`, `INSPIRATION`, `REMIX`, `MERGE_SOURCE`), `actorId`. Unique `(fromStrandId, toStrandId, kind)`. Cycle rejection is enforced by the service plus a recursive-CTE check on write.
- `LoopParticipant`, `LoopSubscription`, `LoopReaction`, `LoopOutcome`, `LoopInvitation`, `LoopModerationRecord` (see `docs/LOOPS.md` §10).

Use independent relational records for Loops, Strands, Strand relationships, participants, subscriptions, reactions and outcomes. Do not store an entire Loop as a single JSON document. PostgreSQL is the initial source of truth. Use indexed relational queries for the first implementation. Only introduce specialised graph infrastructure if measured performance and product requirements justify it.

## 7. Merge behaviour

A merge must be explicit. It should:

- Identify source Strands.
- Identify the resulting Strand.
- Preserve source attribution.
- Record who performed the merge.
- Record the operation time.
- Respect permissions.
- Avoid silently moving or rewriting original contributions.

The initial release may implement a simplified reference-based merge rather than complex collaborative document editing. Merge is a Release 3 capability in the release strategy; the `MERGE_SOURCE` edge kind exists in the M2 model so the reference is recorded correctly from the start.

## 8. Retrieval

- The API must support efficient retrieval of a branch or a bounded section of the Weave. Do not return the entire graph by default.
- Planned endpoints: `POST /loops/:loopId/strands`, `GET /loops/:loopId/strands`, `GET /strands/:id`, `PATCH /strands/:id`, `DELETE /strands/:id`, `POST /strands/:id/edges`, `GET /strands/:id/edges`, `DELETE /strand-edges/:id`, `GET /loops/:loopId/weave`, `GET /loops/:loopId/weave/:strandId`.
- Retrieval is bounded and paginated (cursor pagination, default 20, maximum 100).
- The Weave View renders progressively with collapsed branches and virtualisation; a large Loop is never loaded into memory whole.

## 9. Module boundary

`Weave` decides **how** contributions connect: parent validity, same-Loop hierarchy, cycle rejection, cross-reference separation, bounded retrieval. `Loops` decides **whether** a user may participate and what the Loop's lifecycle state is. Neither module imports the other's write service. They share only the Loop id/status read and the Strand id/existence read. See `docs/ARCHITECTURE.md` §3.3.

## 10. Risks (recorded in the plan)

- **Cycle detection at scale.** Recursive-CTE checks on every Strand write are correct but can become the write-path bottleneck in very large Loops. Mitigation: check only the affected branch (bounded depth), index `StrandEdge(fromStrandId, kind)`, and load-test concurrent Strand creation in M2 (spec Part 27 requires it).
- **Single PostgreSQL as the only durable store.** Correct for M0–M3; the feed and the Weave graph will be the first hot paths. Mitigation: connection pooling (`PgBouncer` from M4), read-replica-ready schema, Redis caching with explicit invalidation.

## 11. Testing (M2, spec Part 27)

Unit and integration coverage must include: Strand relationships, branch integrity, merge behaviour, cross-reference validation, concurrent Strand creation, bounded branch retrieval, Loop permission enforcement, and cycle rejection. A Loop is never declared complete because its UI exists; the relationship model must be real, persistent, testable and independently maintainable.
