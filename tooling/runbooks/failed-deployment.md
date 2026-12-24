# Deployment: first set-up, and when it fails

## First set-up

The Deploy workflow stays idle until these exist. All of them need the repository owner.

1. Create a Cloudflare Pages project named `dev-wefik`, using direct upload rather than a Git connection.
   Set its production branch to `main`.
2. Create an API token with the single permission **Account → Cloudflare Pages → Edit**.
3. In the GitHub repository settings, add the variable `CLOUDFLARE_ACCOUNT_ID` and the secret
   `CLOUDFLARE_API_TOKEN`.
4. Create the environments `preview`, `staging` and `production`. On `production`, turn on
   **Required reviewers**. That rule is what makes promotion manual.
5. Point `dev.wefik.in` at the project, and `staging.dev.wefik.in` at its `staging` branch alias.
6. Protect `main`: require a pull request with one approval, and require the checks of the
   *Content validation* and *Licence compliance* workflows. Without this rule the gates report
   problems but do not stop a merge.

## When a job fails

| Job | Look at | Usual cause |
|---|---|---|
| Preview or staging build | The first `error` line | A page breaks a rule. The line names the rule and the file |
| `pages deploy` | The last lines of the step | An expired token (401 or 403), or a wrong project name (404) |
| `wefik smoke` on staging | Which address failed | `no security headers`: `_headers` was not uploaded. A draft answering 200: the preview build was deployed |
| `wefik smoke` on production | The same | Readers see this. [Roll back](rollback.md) first |

A failed staging job never reaches production, because production waits for it.

## Search

Search needs no separate repair. Its index is built from the pages in the same deployment, so
deploying again rebuilds it. The build stops if the index does not hold exactly the published pages.
