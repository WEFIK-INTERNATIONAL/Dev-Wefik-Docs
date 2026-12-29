# ADR-0018: Vercel for hosting, and one deployment tier

- Status: proposed
- Date: 2026-12-29
- Supersedes: [ADR-0008](0008-cloudflare-platform.md) for hosting
- Deciders: the repository owner

## Context

ADR-0008 chose Cloudflare Pages. The deployment it describes needs, before a single page is
visible: a Cloudflare account ID as a repository variable, an API token as a repository
secret, a Pages project, three GitHub environments, a reviewer rule, and two custom domains.
One of those domains, `staging.dev.wefik.in`, is a second-level subdomain, which Universal SSL
does not cover.

None of it ran. Every `Deploy` run since the workflow landed reports `skipped`, because the
job is gated on a variable nobody set. The site has never been deployed. A pipeline that
promotes a build through staging to production, behind a manual approval, is built for traffic
this project does not yet have, and it has so far produced no deployments at all.

The project is not commercial. It has no revenue and no investor, so a free tier is a
requirement rather than a preference, and the owner has said a paid plan follows funding
rather than preceding it.

## Decision

Host on Vercel, through its GitHub integration, with one tier.

- Vercel watches `main` and builds it. There is no deploy workflow, no API token and no
  account ID in this repository. The integration reads the repository; nothing here holds a
  credential for it.
- Pull requests get a preview URL automatically. That replaces the staging tier: the point of
  staging was to look at a build before it is public, and a preview does that per change.
- `vercel.json` carries the headers the build declares. A unit test asserts it matches
  `headerRules()`, so the two cannot drift.
- The site is served at its Vercel URL until a custom domain is worth adding. Adding
  `dev.wefik.in` later is a dashboard step and changes nothing here.

## Consequences

Setting up deployment is one action by one person: import the repository at vercel.com.
Deleting `.github/workflows/deploy.yml` removes 89 lines and the three environments.

Vercel's Hobby plan is for non-commercial use. This project qualifies today. If that changes
— revenue, a sponsor, an employer standing behind it — the plan has to change with it, and
this ADR is the place that records the obligation. That is a real condition, not a formality.

What is given up: Cloudflare Workers and R2 were part of ADR-0008's reasoning for later work
— bulk bundles, the code-execution platform. Neither exists yet, and neither requires the
documentation site to be hosted on the same platform. When one of them is built, it can run on
Cloudflare while the site runs here; that is a smaller cost than blocking the site on
infrastructure its content has not yet needed.

Reverting is cheap. The build still writes `_headers` and `_redirects`, so a Cloudflare Pages
deployment needs only the credentials that were never added. This ADR narrows nothing about
the build output.

## Alternatives considered

**Cloudflare Pages, as ADR-0008 specified.** No non-commercial condition, and it is where the
later platform work would live. Rejected for now because it needs a credential, a project, two
domains and a certificate puzzle before anything is visible, and the evidence is that this did
not get done.

**GitHub Pages.** The simplest of all, and no second account. Rejected: it cannot serve custom
HTTP headers, so the Content-Security-Policy — `frame-ancestors` in particular, which has no
`<meta>` equivalent — would be lost. Weakening a security gate to simplify deployment is what
CLAUDE.md rule 5 forbids.
