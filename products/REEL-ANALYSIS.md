# From 14 concepts to 7 products

A set of 14 social-media reels was reviewed for product ideas. This records what came out of
it, what was merged, and what was rejected — so that the reasoning is not lost and the same
ideas are not re-litigated later.

## Consolidation

Fourteen reels contained seven distinct products. Most of the overlap was not obvious from
the surface framing.

| Product | Sources | Why they merged |
|---|---|---|
| **Zueat** — restaurant QR ordering | Reels 8, 9 | The same product at two levels of detail. One lists 8 features, the other adds floor maps, split bills and allergens. |
| **WeSchool** — school operations | Reels 3, 5, 10 | Three framings of one product: three school apps, WhatsApp school automation, and coaching attendance alerts. The third is the sharpest expression of the same idea. |
| **WeQueue** — queue and missed calls | Reels 7, 12 | Presented as a barbershop queue and a clinic missed-call tool. Both are a walk-in business with an invisible line and revenue lost when someone gives up. Same domain model. |
| **WeLoyal** — wallet loyalty | Reel 4 | Stood alone. |
| **WeRank** — AI-search visibility | Reels 1, 13, 14 | Three parts of one job: technical crawler readiness, content-gap discovery from Search Console, and reverse-engineering what an assistant actually retrieved. |
| **WeShots** — photo delivery | Reel 6 | Stood alone. |
| **Ad-spend signal** | Reel 11 | Not a product. A lead-scoring signal, proposed into the existing Lead Engine. |

Reel 2 — a list of 25 business tasks someone wanted prompts for — is a content idea, not a
product, and was not taken forward.

## What was rejected, and why

Recording these matters more than recording what was accepted, because each was the most
appealing part of its source.

**Three separate Android apps for a school** (Reel 3). Three store listings, three review
cycles, three update paths, and it asks a parent to install software. Replaced with one
role-based web app, with parents staying on WhatsApp where they already are.

**Scraping Google's Ads Transparency Center** (Reel 11). The Lead Engine's `SOURCES.md`
already rules out scraping Google properties by name. Adding this would have contradicted a
rule while leaving it in the file. Three compliant alternatives were proposed instead.

**Promotional comments on Reddit and forum threads** (Reel 1). Described as solving a
stranger's problem and then "casually mentioning your website". This is what those platforms
ban, it is detectable, and the reputational cost lands permanently on the client's domain.

**Writing a future year into content to look fresh** (Reel 1). "Include 2027 in whatever you
offer" means putting a date on a page that was not updated then. Readers and ranking systems
both catch it. WeRank flags genuinely stale content instead.

**"Guaranteed #1 on Google"** (Reel 1's caption). Nobody can guarantee it. WEFIK does not sell
it.

**Pre-indexing every face in an event gallery** (implied by Reel 6). It would make a far
better product — search by name, instant results — and it means processing biometric data for
hundreds of people who were never asked. WeShots matches only on opt-in, and the cost in
functionality is accepted deliberately.

**Building Zueat's feature list in the order the reels present it.** The reels lead with
menus and finish with games. Built that way the product fails, because a guest who cannot read
a menu is mildly inconvenienced while a kitchen that drops an order on a Saturday night gets
the product torn out. The roadmap is inverted: kitchen reliability first, games last.

## What the source material got right

Worth recording as well, because two reels were notably more honest than the rest.

**Reel 12 on pricing.** It states plainly that the "lakhs per month" framing is wrong, that a
single clinic pays ₹2,000–4,000 a month, that the business is fifty clinics rather than one,
and that the author's own build had earned nothing and had never run in a real clinic. That
is the correct shape for this whole category and it is quoted in both the WeQueue and WeSchool
plans, against Reel 5's ₹25,000–50,000 claim.

**Reel 10 on the problem.** A child leaves for class and never arrives; the parent assumes
they are in class, the teacher assumes they were kept home, and nobody confirms until the day
ends. That is a genuinely sharp problem statement, it is measurable, and it became the centre
of WeSchool rather than one feature among twenty.

**Reel 4 on the install problem.** Nobody installs an app for a café. The wallet pass sidesteps
the entire funnel. That observation is the whole reason WeLoyal is worth building.

**Reel 14 on AI search.** Pages that were retrieved and then dropped are the most actionable
signal available and nobody looks at them. That insight is the core of WeRank.
