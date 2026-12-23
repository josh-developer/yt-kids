---
name: deploy
description: >-
  Ship Mitti Play (yt-kids) to the test or production environment: the branch
  flow, promoting test to main, watching the CI deploy, verifying the live
  site, and rolling back. Load whenever asked to deploy, publish, release,
  promote, ship to test/staging/production, or roll back.
---
# Skill: Deploy Mitti Play

Deploys are done by GitHub Actions (`.github/workflows/ci.yml`), never from a
laptop in the normal flow. A push to a deploy branch runs `verify` (lint,
typecheck, test — `test` also builds) and then `deploy`, which builds with
`CLOUDFLARE_ENV` set and runs `wrangler deploy`.

## Environments

| Env        | Branch | Worker         | URL                       | `APP_ENV`    |
|------------|--------|----------------|---------------------------|--------------|
| local      | any    | —              | `http://localhost:3000`   | `development`|
| test       | `test` | `kidtube-test` | https://test.kidtube.uz   | `test`       |
| production | `main` | `kidtube`      | https://kidtube.uz        | `production` |

- Env blocks live in `apps/app/wrangler.jsonc` (`env.test`, `env.production`).
  `CLOUDFLARE_ENV` picks one at **build** time; the Cloudflare Vite plugin
  writes the resolved config to `dist/server/wrangler.json`, so
  `wrangler deploy` must not also get `-e`.
- The Cloudflare token and account id are GitHub environment secrets
  (`test`, `production`). Never copy them into the repo or a `.env`.
- Every non-production response carries `X-Robots-Tag: noindex`, so test never
  reaches a search index.
- The browser console prints the build: `Mitti Play <env> · built <time>` — the
  quickest way to confirm which build a page is running.

## Branch flow

```text
feat/<topic> ──PR──▶ test ──PR──▶ main
                     │            │
                     ▼            ▼
             test.kidtube.uz   kidtube.uz
```

1. **Work** on `<type>/<topic>` cut from the latest `origin/test`
   (types: `feat`, `fix`, `perf`, `docs`, `test`, `chore`). Follow the
   `create-a-pr` skill for commits, validation and the PR body.
2. **Test env**: open the PR with base `test`. When CI is green, merge it —
   the push to `test` deploys test.kidtube.uz.
3. **Production**: open a PR from `test` to `main` titled
   `Release: <what ships>` listing the PRs it carries. When CI is green,
   merge it — the push to `main` deploys kidtube.uz.

Never push straight to `test` or `main`; always go through a PR so `verify`
runs first. Do not force-push either branch.

`main` receives only `test` → `main` merges, so `test` should always contain
`main`. If `main` ever gets ahead (a hotfix), merge `main` back into `test`
before the next release.

## Doing it

```bash
git fetch origin
git checkout -b feat/<topic> origin/test
# ...work, validate (pnpm build && pnpm typecheck && pnpm lint && pnpm test)...
git push -u origin feat/<topic>
gh pr create --base test --head feat/<topic> --title "..." --body-file <file>

gh pr checks <pr> --watch            # wait for verify on the PR
gh pr merge <pr> --merge             # merge commit, like existing history
gh run list --branch test --limit 1  # the deploy run the merge started
gh run watch <run-id> --exit-status  # wait for verify + deploy

gh pr create --base main --head test --title "Release: ..." --body-file <file>
gh pr checks <pr> --watch
gh pr merge <pr> --merge
gh run list --branch main --limit 1
gh run watch <run-id> --exit-status
```

Merging into `test` or `main` publishes to real users (production) or to
the shared test site: do it only when the user asked for that deploy.

## Verify after every deploy

1. The run's `Deploy` job is green: `gh run view <run-id>`.
2. The site answers with the new build:
   ```bash
   curl -sI https://test.kidtube.uz/en | head -1        # or https://kidtube.uz/en
   curl -s https://kidtube.uz/en | grep -o 'built [^"]*' | head -1
   ```
3. Open the changed pages for both locales (`/en/...`, `/uz/...`) and check
   the feature works there, not only locally.
4. PWA: when the precached shell changes (new route, new page), bump
   `CACHE_NAME` in `apps/app/public/sw.js` so installed apps pick it up.

If `verify` fails, fix forward on the feature branch (or a new `fix/...`
branch into `test`) and push again; nothing deploys until it is green.

## Roll back production

Fastest — re-activate the previous version (no rebuild):

```bash
pnpm --filter app exec wrangler deployments list --name kidtube
pnpm --filter app exec wrangler rollback <version-id> --name kidtube
```

(The Cloudflare dashboard → Workers → `kidtube` → Deployments does the same.)
Then make the repository match: revert the release merge on `main` through a
PR (`git revert -m 1 <merge-sha>`), or fix forward through `test`. A rollback
alone is overwritten by the next push to `main`.

## Hotfix

For an urgent production-only fix: branch `fix/<topic>` from `origin/main`,
PR into `main`, merge after CI is green (deploys production), then merge `main`
back into `test` so the next release does not undo it.

## Manual deploy (last resort)

Only if CI is down and the user asks for it, with Cloudflare access on this
machine (`wrangler login`):

```bash
CLOUDFLARE_ENV=test pnpm build          # or production
pnpm --filter app exec wrangler deploy  # no -e: the build already chose the env
```

Say in the PR or chat that it was deployed by hand, from which commit.
