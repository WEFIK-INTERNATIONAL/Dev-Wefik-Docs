# Roll back a deployment

For a release that breaks the site. Target: under 5 minutes. **Roll back first, find out why second.**

For one wrong page, use [Unpublish dangerous content](s1-content-unpublish.md) instead. An older
deployment usually contains the same page.

## Steps

1. In the Cloudflare dashboard, open **Workers & Pages → dev-wefik → Deployments**.
2. Find the last production deployment that worked. Open its **⋯** menu and choose
   **Rollback to this deployment**.
3. Confirm the site works:

   ```bash
   pnpm wefik smoke https://dev.wefik.in
   ```

4. Stop the broken version from going out again: revert its commit on `main`. Until that is merged,
   do not approve a production deployment.

Readers with saved pages need nothing. `sw.js` is sent with `Cache-Control: no-cache`, so their browser
checks for the restored version on the next visit before it uses the saved one.

## Rehearsals

| Date | Who | Time to restore | Result |
|---|---|---|---|
| — | — | — | **Not done yet.** Needs the Cloudflare project |
