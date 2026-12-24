# WEFIK product portfolio

Last reviewed: 2026-12-23.

## Products

| Product | What it is | Repository | State |
|---|---|---|---|
| **WeKids** | A learning garden for children aged 3–9. PWA with an Android TWA. | [wekids](https://github.com/WEFIK-INTERNATIONAL/wekids) | **Live** at wekids.wefik.in, v2.4.0 |
| **Lead Engine** | Finds Indian small businesses needing a website. Evidence-gated, Google Sheet interface. | [leads](https://github.com/WEFIK-INTERNATIONAL/leads) | **Built**, v2 |
| **Zueat** | QR ordering and restaurant floor operations. | [zueat](https://github.com/WEFIK-INTERNATIONAL/zueat) | Planning |
| **WeSchool** | School and coaching operations over WhatsApp. | [weschool](https://github.com/WEFIK-INTERNATIONAL/weschool) | Planning |
| **WeQueue** | Virtual queue and missed-call recovery for walk-in businesses. | [wequeue](https://github.com/WEFIK-INTERNATIONAL/wequeue) | Planning |
| **WeLoyal** | Loyalty cards in Apple and Google Wallet. No app. | [weloyal](https://github.com/WEFIK-INTERNATIONAL/weloyal) | Planning |
| **WeRank** | AI-search visibility: get retrieved and cited by AI assistants. | [werank](https://github.com/WEFIK-INTERNATIONAL/werank) | **Milestone 1 built** — crawler readiness checker, 83 tests, working CLI |
| **WeShots** | Event photo delivery — guests find their own photos from a selfie. | [weshots](https://github.com/WEFIK-INTERNATIONAL/weshots) | Planning |

Every product repository carries the same document set, so an agent or a developer can pick
any of them up cold:

| File | What it is for |
|---|---|
| `README.md` | What the product is, written for a reader |
| `CLAUDE.md` | How to work in this repo: stack, conventions, which skills to invoke, what to refuse |
| `docs/PRD.md` | Requirements, user stories with acceptance criteria, boundaries, success measures |
| `docs/ARCHITECTURE.md` | Shape, stack, and the parts that need care |
| `docs/DECISIONS.md` | Decisions already made, with reasoning — argue with these, do not silently rebuild |
| `docs/TASKS.md` | Ordered backlog; each task states what done means |

WeRank also has working code. The others are planning only.

## The house stack

Set by `wekids`, which is the most mature product, and followed by the new plans unless there
is a reason not to:

- Vite + TypeScript, shipped as an installable PWA.
- Node 20+ for services.
- Postgres (Supabase) where a database is needed.
- Cloudflare Workers, Pages and R2 for hosting and storage.
- Playwright for end-to-end tests.
- A `brand/` directory with a render step.
- A `CHANGELOG.md` and a README written for a reader, not for a repository.

## Recommended build order

Ordered by how much can start today, not by how appealing the product is.

### 1. WeRank — started
Milestone 1 is built: `packages/readiness` is a working crawler-readiness checker with 83
passing tests and a CLI that exits non-zero on a blocker. Its exit criterion is not yet met —
it has never run against a live site, because the build sandbox had no open internet access.
That is task T2.

It was first because it is the only product in the set with **no external approval blocking it**. No WhatsApp Business
API, no wallet certificates, no telephony provider, no payment gateway, no legal review
gating the first commit. Its first milestone — crawler readiness checking — is useful
standalone, sellable standalone, and WEFIK would use it on its own domains immediately.

### 2. WeQueue — smallest complete product
The narrowest scope and the shortest path to something genuinely finished rather than
perpetually half-built. One caveat: missed-call recovery depends on a telephony provider that
has not been chosen, so the queue half should be built first and should stand alone without it.

### 3. Zueat — largest surface, existing repo
The biggest feature set and the most ways to fail in front of a paying guest. Its roadmap is
deliberately ordered to build the riskiest part first. Needs hardware decisions before code.

### 4. WeSchool — highest value, slowest start
Arguably the strongest idea in the set, and gated on WhatsApp Business API approval, template
approval, a verified number and a pilot school that has agreed in writing. Start the approvals
on day one and build while they are pending.

### 5. WeLoyal — long runway
Gated on Apple Developer enrolment, a Pass Type ID certificate, and Google Wallet issuer
approval. Also carries a permanent operational commitment: Apple's signing certificate
expires annually and every issued pass breaks if it lapses. Do not start until someone owns
that renewal.

### 6. WeShots — needs a legal answer first
Processes biometric data about people who never signed up. Milestone zero is a written review
of obligations under India's DPDP Act and any other target market. Its first milestone is
deliberately photo delivery with no face matching at all, which is useful on its own and
de-risks everything after it.

## Cross-product notes

- **Zueat and WeLoyal overlap.** Zueat's rewards surface should probably be WeLoyal rather
  than a second loyalty system. Decide before building either one's rewards.
- **Zueat and WeQueue overlap.** Restaurants that queue guests at the door want WeQueue, not a
  reservations feature inside Zueat.
- **WeSchool and WeKids do not overlap.** One is school administration, the other is a
  children's learning app. They share a brand and nothing else — no code, no data, no account
  model. Worth stating because the names invite the assumption.
- **Three products need WhatsApp or SMS messaging.** WeSchool, WeQueue and Zueat all send
  messages. The messaging adapter should be a shared package, and the WhatsApp Business API
  approval done once.
- **WeRank should be used on WEFIK's own products first.** It is the cheapest possible
  validation and the results are directly useful.

## Standing commitments recorded in these plans

Written into the product specifications so that a later sales conversation cannot quietly
cross them:

- **WeRank** will not generate forum or review comments, fake freshness dates, or claim
  guaranteed placement.
- **WeShots** will not pre-index faces without opt-in, link faces across events, or match
  children.
- **WeSchool** biases towards escalating an unclear parent reply to a human rather than
  guessing, and never infers from silence.
- **WeLoyal** caps push messaging at one per customer per week, not configurable upward.
- **Zueat** will not filter review prompts by sentiment.
- **Lead Engine** keeps its existing rule against scraping Google properties. See the
  [ad-spend signal proposal](https://github.com/WEFIK-INTERNATIONAL/leads/blob/claude/ad-spend-signal-proposal/docs/PROPOSAL-ad-spend-signal.md).
