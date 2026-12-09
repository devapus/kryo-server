# Kyro — Product Summary

**Source:** KYRO Master Product Specification, Technical Architecture & AI Engineering Brief, v1.0.
**Status:** M0 — product and engineering foundation. This document distils the specification; it adds no new claims. Where the specification is silent or contradictory, the gap is recorded in the implementation plan (§8) and in `docs/DECISIONS/`, not resolved here.

## What Kyro is

Kyro is a participation-first social network. People connect, express themselves, discover ideas and create things together. Its tagline is **"Make something happen."**

Kyro combines a familiar social network — feed, profiles, following, reactions, comments — with a signature feature, **Kyro Loops**: living collaborative experiences that evolve through connected contributions, powered by the **Weave** engine.

Kyro is not positioned as another TikTok, Instagram, X, Facebook or Threads alternative. Its differentiation is the behaviour it enables: participation over passive consumption.

## Mission and vision

- **Mission:** make connecting, creating and participating online more meaningful, accessible and engaging.
- **Vision:** a new generation of social interaction where everyone has something to contribute and ideas can grow through people.

## Product principles

1. Participation over passive consumption.
2. Discovery over popularity alone.
3. Creativity over imitation.
4. Community over vanity metrics.
5. Simplicity over unnecessary complexity.
6. Privacy and user control by design.
7. Performance across different devices and network conditions.
8. Meaningful interactions over artificial engagement.
9. Accessibility and inclusivity.
10. Global readiness from the beginning.

## Brand personality

Bold, expressive, modern, technologically ambitious, creative, human, globally relevant, premium without being intimidating. It should not feel like a corporate enterprise dashboard, a childish entertainment application, or a generic cryptocurrency product.

## Target users and market

Kyro is intended for everyone — students, creators, developers, artists, entrepreneurs, educators, professionals, entertainment and sports communities, businesses, interest-based communities and everyday social media users. It is not restricted to a particular profession, age group, nationality, educational level or interest category.

- **Origin:** Nigeria. Initial community-building market: Nigeria.
- **Subsequent markets:** Ghana, Kenya, the United Kingdom, the United States, and other English-speaking markets.
- **Long-term objective:** global availability and localisation.

Nothing Nigeria-specific is hardcoded into authentication, phone numbers, currency, time zones, location handling or user identity. International phone formats, time zones, date formatting, localisation-ready strings and region-aware discovery are required from the start.

Age eligibility and child-safety requirements must be established in the launch policy and implemented in registration and moderation. No age has been set yet — see decision D-14 in the implementation plan.

## The six product domains

1. **Social Feed** — publish, follow, react, comment, repost, save, discover. Content types: text, image, multiple-image, video, link, polls, and future audio posts. Visibility: Public, Followers, Private/restricted.
2. **Kyro Loops** — the signature feature. A Loop begins as a question, idea, challenge, discussion, creative project, poll, image, video or proposal, and grows through connected contributions. See `docs/LOOPS.md`.
3. **Kyro Discover** — find people, content, Loops, Spaces and communities, with ranking that is not popularity-only. See `docs/PRD.md` §6.
4. **Kyro Spaces** — interest-based communities with membership, roles, rules, announcements and community Loops. A Space is a community container; a Loop is a collaborative experience. They are not duplicates of each other.
5. **Kyro Inbox** — one-to-one and group messaging with text, images, video, voice notes, replies, reactions, message requests, read receipts and typing indicators.
6. **Kyro Identity** — profiles (display name, unique username, photo, bio, location, website, interests), follow graph, privacy settings, and future verified/creator profiles and Kyro Passport.

## Home feed

Home is the primary entry point, with two explicit modes:

- **For You** — personalised discovery: recommended creators, relevant posts, active Loops, interesting discussions, new creators.
- **Following** — content from accounts the user follows, with chronological ordering available as a predictable option. The Following feed must not be hidden beneath algorithmic discovery.

Feed ranking must not rely exclusively on likes or follower counts. Requirements include infinite scrolling with controlled pagination, pull to refresh, skeleton loading, empty states, error and retry states, optimistic reactions, efficient media loading and duplicate-content suppression.

## Mobile experience

Mobile-first, Android and iOS; web and desktop are future platforms. Primary navigation is a five-item bottom navigation: Home, Discover, Create, Inbox, You. Create is visually prominent and opens a menu listing only capabilities that are actually enabled (New Post, New Loop, Upload Media, Create Poll, Start Space — each only when its release has landed).

Onboarding is short and skippable where possible: welcome, introduction, registration, username selection, profile setup, interest selection, suggested people and Spaces, suggested Loops, personalised Home.

Every screen must have loading, empty and error states, retry behaviour where appropriate, a clear primary action, accessible labels, a keyboard-safe layout, responsive behaviour and appropriate touch targets. Performance on lower-end Android devices is a core requirement.

## Initial community categories

Entertainment, Education, Technology, Lifestyle, Sports, Creative arts, Business, General discussions, and other user-defined interests. Categories are configurable data, not hardcoded values.

## North Star metric

**Weekly Meaningful Participants** — the number of unique users who complete at least one meaningful Loop contribution or substantive social interaction within a seven-day period. Passive impressions alone do not count.

## Monetisation

No aggressive monetisation of the initial product. Basic social participation must remain broadly accessible, and creating and participating in Loops must not require cryptocurrency, paid tokens or a subscription. Future possibilities (Kyro Premium, Creator Studio, Premium Spaces, paid events, creator subscriptions, business profiles, contextual advertising, developer API tiers) are out of scope for the MVP.

## Out of scope for the initial MVP

Cryptocurrency, mandatory wallet integration, tokens, blockchain-based identity, advanced AI, live streaming, complex monetisation, a full desktop application, premature microservices, a dedicated graph database, sophisticated machine-learning recommendations, fully featured business management tools, and complex real-time collaborative document editing.

## Current state

M0 (foundation) is partially implemented — see `docs/ROADMAP.md`. No product features (registration, posts, Loops) exist yet; those land in M1–M3.
