# Kyro — Product Requirements Document

**Source:** KYRO Master Product Specification v1.0, Parts 1–11, 14–15, 18–25, 29–30.
**Status:** M0. This PRD restates the specification's requirements. It introduces no new requirements. Items the specification leaves open are marked **Open** with a reference to the decision in the implementation plan; they are not filled in here.

## 1. Product overview

Kyro is a participation-first social network (see `docs/PRODUCT.md`). The product must feel familiar enough that a new user understands it immediately, and distinctive enough that they recognise they are using something different.

## 2. Users and markets

- Audience: everyone; no restriction by profession, age group, nationality, educational level or interest category.
- Origin and first market: Nigeria. Then Ghana, Kenya, the United Kingdom, the United States, and other English-speaking markets. Long-term: global availability and localisation.
- **Open:** age eligibility and child-safety requirements (decision D-14). To be established in launch policy with legal advice for Nigeria and launch markets; implemented in registration and moderation. No age is set in this PRD.

## 3. Social Feed

### 3.1 Posting

- Content types: text, image, multiple-image, video, link, polls; audio posts are future.
- Composer: text input, media attachment, preview, draft saving, audience selection, content category, mentioning users, link handling, submission validation, upload progress, failure recovery. The composer must not be unnecessarily complicated.
- Visibility: Public, Followers, Private/restricted where applicable.
- Interactions: like/react, comment, reply to comments, repost, quote (repost with commentary), bookmark, share externally, follow the author, report content, mute or block the author.
- Posts and Loops must be distinguished visually and structurally. A Loop must never be treated as an ordinary post with a large comment section.

### 3.2 Home feed

- Two modes: **For You** (personalised discovery) and **Following** (chronological option available; not hidden beneath algorithmic discovery).
- Ranking must not rely exclusively on likes or follower counts (see §6).
- Infinite scrolling with controlled pagination, pull to refresh, skeleton loading, empty states, error and retry states, optimistic reactions, efficient media loading, duplicate-content suppression, refresh without losing the user's position unnecessarily.

### 3.3 Release note

Release 1 ships text and image posts only. Video posts are Release 3, although video is a supported content type in the data model from M1. Polls are not listed in Release 1; the Create menu exposes them only when enabled.

## 4. Kyro Loops

Full requirements in `docs/LOOPS.md`; engine requirements in `docs/WEAVE.md`. Summary:

- A Loop is a living collaborative experience initiated by a user and expanded through contributions. It can begin as a question, idea, challenge, discussion, creative project, poll, personal experience or media-led discussion.
- Lifecycle states: Draft, Active, Paused, Resolved, Archived, Restricted. Lifecycle state is separate from participation permissions; a resolved Loop may remain readable and allow further discussion if the creator permits it. Resolution is not permanent deletion or lockout.
- Creation fields: title, prompt/description, category, optional cover image, optional attachments, participation permissions, visibility, optional contribution guidelines, optional closing/review date. First-time creation must take under one minute for a familiar user.
- Participation: read the prompt, browse contributions, reply, branch, remix (when supported), reference, follow, react, share, receive updates, report.
- Permissions: anyone, followers only, invited users only, approval required; specific branches lockable; pause, resolve and archive. Creator permissions must not override platform safety policies, and creators must not be able to prevent platform moderation or remove audit records.
- Two views: **Conversation View** (chronological, default on mobile) and **Weave View** (pan/zoom, collapse/expand, cross-references and merges, progressive loading — never render every node of a large Loop at once).
- Loop notifications: new direct contribution, reply, mention, contribution approval/rejection, activity in a subscribed Loop, branch activity (subject to preferences), resolution, moderation action affecting the user's contribution.
- Creator analytics: views, participants, contributions, branch count, active contributors, reactions, shares, resolution status. Advanced analytics follow after launch.

## 5. Discover

- Sections: For You, Trending, New Loops, Growing Loops, People, Topics, Spaces, Completed Loops, Search. Near Me is a future capability, only with explicit location permission and clear privacy controls.
- Search must eventually cover users, posts, Loops, Spaces, topics and hashtags. Initial search uses PostgreSQL full-text search and indexed queries. No Elasticsearch or dedicated search cluster prematurely.
- **M1 scope (plan §8, gap 8):** users (by username/display name) and Loops (by title). Posts and Spaces join search in M3.
- Ranking principles: user interests, follow graph, content relevance, recency, participation quality, contribution diversity, Loop activity, user feedback, safety and visibility restrictions. Avoid ranking on likes, views or follower count alone. Prevent excessive exposure to the same creators; give new users and smaller creators reasonable discovery opportunities. Respect blocks, mutes, restricted accounts, visibility permissions, content preferences, region and language preferences. Provide a way to reset or adjust recommendation preferences.
- Initial implementation: PostgreSQL-backed candidate retrieval with a modular, replaceable ranking service. No machine-learning recommendation infrastructure before real user activity justifies it.
- **Open:** the feed ranking formula (plan §8, gap 9). M1 approach: chronological Following feed plus a transparent, documented heuristic For You feed (recency + follow-graph + interest match + diversity cap), explicitly replaceable.

## 6. Spaces

Interest-based communities: name, description, profile and cover images, category, public or private visibility, membership, join requests, member roles, community rules, announcements, discussions, community Loops, member discovery, reporting, moderation.

Roles: Owner, Admin, Moderator, Member. Role permissions are explicit and server-enforced; hiding a button in the frontend is not authorisation.

Spaces are discovered through interest preferences, recommendations, search, shared Loops and member profiles.

## 7. Inbox

- One-to-one and group messaging: text, images, video, voice notes, replies, reactions, deletion per defined policy, message requests, conversation search, conversation mute, block and report, unread indicators, typing indicators, read receipts, timestamps, sharing a post or Loop into a conversation.
- Messaging permissions: Everyone, People they follow, Nobody (except approved requests where appropriate). Message requests are separated from normal conversations. Blocking must prevent future communication per platform policy.
- Real-time via WebSockets; the backend remains authoritative. Messages are persisted in PostgreSQL. Redis may hold presence, ephemeral typing indicators, distributed WebSocket coordination and short-lived real-time state. The client reconciles optimistic messages with server-confirmed records; reconnects, missed-event recovery and duplicate-event protection are required. A successful WebSocket send is never proof of durable storage.
- Do not advertise end-to-end encryption unless it has been designed, implemented and independently assessed. An eventual E2EE system requires a dedicated threat model, key management design, multi-device strategy and recovery policy.
- **Release note:** Inbox is Release 3. Part 8.2 of the specification lists voice notes under "initial functionality", but Release 3 defers voice notes to the ecosystem release; Part 8.2 describes the complete Inbox, not the first Inbox. M3 implements text/image/video first.

## 8. Identity

- Profile: display name, unique username, profile photo, bio, optional location, optional website, interests, joined date, followers, following, posts, created Loops, participated Loops, Spaces, profile privacy settings.
- Interactions: follow, unfollow, follow request where applicable, message if permitted, share profile, report, block, mute.
- Usernames must be unique. Username validation must support a documented set of allowed characters and length limits.
- Profile privacy is enforced at the backend, not merely reflected in the frontend.
- Future: verified profiles, creator profiles, business profiles, Kyro Passport (a possible social identity and participation record, not an MVP dependency), contribution history, creator analytics.
- **Open:** username rules (decision D-05) — proposed 3–30 characters, lowercase letters/digits/underscore/dot, starting with a letter, no consecutive dots, reserved list (`admin`, `support`, `kyro`, `system`, …). Provisional until the founder confirms.
- **Open:** private-account model (decision D-16). Profiles are public-by-default in M1; `visibility: PRIVATE` restricts post visibility, and follow requests ship with private profiles in M3. To be confirmed.

## 9. Mobile application

- Five-item bottom navigation: Home, Discover, Create, Inbox, You. Create is visually prominent without disrupting navigation accessibility.
- Create menu: New Post, New Loop, Upload Media, Create Poll, Start Space — only capabilities actually enabled. In M1 the menu lists only New Post, New Loop (from M2) and Upload Media; Poll and Start Space appear when their releases land.
- Onboarding (short, skippable): welcome, introduction, registration, username selection, profile setup, interest selection, suggested people and Spaces, suggested Loops, personalised Home. Do not demand excessive profile information before a user can explore.
- Every screen: loading, empty and error states, retry where appropriate, clear primary action, accessible labels, keyboard-safe layout, responsive behaviour, appropriate touch targets.
- Accessibility: screen readers, dynamic font sizing where practical, sufficient contrast, accessible interaction labels, reduced-motion preferences, keyboard navigation on future web, clear focus states.
- Performance on lower-end Android devices is a core requirement.

## 10. User journeys

The specification defines seven journeys (Part 11): first-time user; creating a post; starting a Loop; participating in a Loop; collaborative creation (branches, references/merges, recorded outcome); discovering people; safety and reporting (report, reason, optional context, confirmation, processing, enforcement/resolution notification where appropriate, appeals when applicable). Each journey's success criterion is as stated in the specification; no journey is complete in M0.

## 11. Notifications

Channels: in-app, push, email for appropriate account events. Types: new follower, follow request, follow accepted, post reaction, comment, comment reply, mention, Loop contribution, Loop reply, Loop invitation, Loop resolution, Space invitation, Space activity, new message, security event, moderation event.

Requirements: user preferences, grouping, read/unread state, deduplication, delivery retries, quiet/muted settings where appropriate, no unnecessary notification spam.

**Open:** grouping/dedup windows (plan §8, gap 10). M1 proposes 15-minute grouping windows for reactions and immediate delivery for messages and mentions, for approval.

## 12. Media pipeline

Upload flow: client requests upload authorisation → backend validates user and requirements → backend issues a signed upload URL or equivalent → client uploads to object storage → backend verifies completion → asset enters processing → workers validate and transform → variants created → asset becomes available per its access policy → post or Strand references the asset.

- Images: JPEG, PNG, WebP; other formats only when intentionally supported. Thumbnail and display variants.
- Video: dedicated processing capability — duration limits, file-size limits, format validation, thumbnail generation, transcoding, adaptive delivery where justified, processing status, retry behaviour. Video upload must not block the application.
- Security: verify file type from content, not extension; validate actual contents; enforce size limits; restrict executable formats; scan unsafe files where appropriate; private access controls for restricted media; prevent unauthorised downloads.
- Never store large image or video binaries in PostgreSQL; store metadata and object references only.
- **Open:** media limits (plan §8, gap 6). The specification says "consider" limits without numbers. M1 will propose 10 MB images and 100 MB / 60 s video as defaults, for approval.
- **Open:** S3-compatible storage provider (decision D-09). To be decided before M1 media work.

## 13. Analytics and measurement

- North Star: Weekly Meaningful Participants (see `docs/PRODUCT.md`).
- Supporting metrics: registration completion, onboarding completion, time to first meaningful action, first Loop participation, Loop creation rate, contribution rate, branch creation rate, participant diversity, Loop resolution rate, D7 and D30 retention, invitation rate, creator retention, safety report rate, moderation response time.
- Event taxonomy (examples): `user_registered`, `onboarding_completed`, `post_created`, `post_reacted`, `loop_created`, `loop_viewed`, `strand_created`, `strand_referenced`, `loop_subscribed`, `loop_resolved`, `space_joined`, `message_sent`, `user_followed`, `content_reported`. Avoid collecting unnecessary personal or sensitive data; analytics must respect privacy and applicable consent requirements.
- Beta hypotheses (hypotheses, not launch promises): ≥70% onboarding completion; new users complete a meaningful action in their first session; D7 retention ≥25%; ≥30% of weekly active users meaningfully participate; ≥50% of public test Loops receive contributions. Tracked by cohort, platform and device class.
- **Open:** analytics/consent model (decision D-17). Proposed: analytics on by default for product metrics, no advertising identifiers, no sale of data; explicit opt-in for any future third-party analytics. To be confirmed.

## 14. Performance targets (to validate, not claims)

- ≥99.5% crash-free sessions during beta.
- Responsive primary interactions under normal network conditions.
- Fast first meaningful screen.
- Stable feed scrolling on lower-end supported Android devices.
- No unbounded graph rendering.
- No duplicate durable messages caused by retries.
- No silent loss of critical user actions.
- Graceful handling of poor connectivity.

Actual performance must be measured on real devices.

## 15. Acceptance criteria (final, Part 30)

Public launch requires all of the following; none is met in M0:

- **Product:** users can register and create identities; discover people; follow accounts; create and interact with posts; create and participate in Loops; create branches; contributions preserve relationships and attribution; discover interesting Loops; receive relevant notifications; report and block abusive accounts; control important privacy settings.
- **Engineering:** modular, maintainable backend; PostgreSQL data integrity enforced; API contracts documented; WebSocket authorisation works; background jobs reliable; media storage secure; pagination implemented; core business logic has automated tests; CI passes; database backups and recovery verified; production configuration separated from development.
- **UX:** understandable navigation; onboarding not unnecessarily long; acceptable feed performance; intuitive Loop participation; easy Conversation View; navigable Weave View; complete loading and failure states; accessibility considered; both light and dark themes usable.
- **Safety:** reporting works; blocking works; permissions enforced; private content remains private; moderation processes documented; account recovery exists; community standards published.
