# Unpublish dangerous content (S1)

For a page that gives wrong security guidance, can cause data loss, or breaks a licence.
**Take it down first. Fix it afterwards.** Target: gone from the site within 1 hour.

Do not roll the site back. An older deployment usually contains the same page.

## Steps

1. **Say you have it.** Comment on the report, or on the private advisory, with the page and the time.

2. **Set the page to draft.** In `content/…/{slug}.mdx`:

   ```yaml
   status: draft
   ```

   Not `archived`: archived pages stay readable at their address.

3. **Check nothing else links to it.** A published page may not link to a draft, so this names every
   page that has to change too:

   ```bash
   pnpm wefik validate
   ```

4. **Open a pull request** titled `S1: unpublish {title}` and have one maintainer approve it. Say
   what is wrong in the advisory, not in the pull request, if the problem is not public yet.

5. **Merge, then approve the production deployment** in the Deploy workflow as soon as staging passes.

6. **Confirm it is gone.** The first command checks every page and fails if a draft answers. The
   other two should each print `404`:

   ```bash
   pnpm wefik smoke https://dev.wefik.in
   ```

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' https://dev.wefik.in/{path}/
   ```

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' https://dev.wefik.in/{path}.md
   ```

Copies saved for offline reading are deleted the next time the reader opens the page while online:
the service worker asks the network first and drops its copy on a 404. A device that stays offline
keeps its copy. Nothing can reach it.

## If the pipeline is broken

Block the address in Cloudflare: **Rules → Redirect Rules**, match the path and its `.md`, redirect to
`/`, status 302. Remove the rule once a deployment without the page is live.

## Afterwards

- Fix the page within 24 hours. A security reviewer checks it before it returns.
- Note the correction on the page for 30 days.
- For a security error, re-review the author's other pages in the `security` domain.
- For a licence breach, follow
  [If a violation is discovered](../../docs/03-ingestion/01-license-compliance.md#if-a-violation-is-discovered).

## Rehearsals

Rehearse at every phase gate, and record it here.

| Date | What | Who | Time | Result |
|---|---|---|---|---|
| — | Against staging | — | — | **Not done yet.** Needs the Cloudflare project |

Two parts of this run in CI on every change: `tests/build` publishes a page, sets it back to draft
and checks every output for it, and `tests/e2e/offline.spec.ts` checks that a saved copy is deleted.
