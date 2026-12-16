# Impulse Release & Deploy Automation

This guide documents the one-time operator setup and repeatable release flow for the two public Apache-2.0 repositories:

- **Engine & npm package:** `zuboto-dev/impulse` → npm package `impulse-video` (via `.github/workflows/release.yml` using passwordless **npm OIDC Trusted Publishing** + Sigstore provenance).
- **Showcase & Docs site:** `zuboto-dev/impulse-site` → Cloudflare Pages project `impulse` at `https://impulse.zuboto.com` (via `.github/workflows/deploy.yml`).

No long-lived `NPM_TOKEN` secret is required in GitHub Actions.

---

## 1. One-Time Setup: npm Trusted Publisher (OIDC)

Configure **Trusted Publishing** on `npmjs.com` so GitHub Actions mints a short-lived OIDC token (`id-token: write`) and attaches a cryptographic provenance attestation on every tagged release.

1. Sign in to `https://www.npmjs.com` with a maintainer account that has publish access to `impulse-video` *(note: `impulse-video` is already published on npm since `v1.0.0`, satisfying npm's prerequisite that the package must exist before configuring Trusted Publishing)*.
2. Open **Packages → `impulse-video` → Settings → Trusted Publishers**.
3. Click **Add Trusted Publisher**, select **GitHub Actions**, and enter the exact coordinates:

   | Field | Value |
   | ----- | ----- |
   | **Organization or user** | `zuboto-dev` |
   | **Repository** | `impulse` |
   | **Workflow filename** | `release.yml` |
   | **Environment name** | *(leave blank unless restricting to a named GitHub Environment)* |

4. Save the Trusted Publisher rule.
5. Verify that `zuboto-dev/impulse` has **no** legacy `NPM_TOKEN` or `NODE_AUTH_TOKEN` secrets under **Settings → Secrets and variables → Actions** (leaving static tokens unset ensures `npm >= 11.5.1` performs native OIDC authentication).
6. *(Recommended hardening after your first verified OIDC release)*: Under `impulse-video` **Settings → Publishing access**, select **Require two-factor authentication and disallow tokens** so only OIDC Trusted Publishing or interactive 2FA can publish new versions.

---

## 2. One-Time Setup: Cloudflare Pages Auto-Deploy Secrets

Configure two least-privilege repository secrets on `zuboto-dev/impulse-site` so every push to `main` validates and deploys the static site automatically.

1. In the **Cloudflare Dashboard**, create a scoped API token (**My Profile → API Tokens → Create Token → Create Custom Token**):
   - **Token name:** `impulse-site-pages-deploy`
   - **Permissions:** `Account` → `Cloudflare Pages` → `Edit`
   - **Account Resources:** Include → your owning Cloudflare account only
   - Copy the generated token value.
2. Locate your **Cloudflare Account ID** in the Cloudflare Dashboard (**Workers & Pages → Overview → Account ID**).
3. Open `https://github.com/zuboto-dev/impulse-site/settings/secrets/actions` and add two **Repository secrets**:

   | Secret Name | Value |
   | ----------- | ----- |
   | `CLOUDFLARE_API_TOKEN` | Scoped API token with `Cloudflare Pages:Edit` permission |
   | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Account ID owning the `impulse` Pages project |

4. Confirm the Cloudflare Pages project `impulse` exists and has the custom domain `impulse.zuboto.com` attached.

---

## 3. Releasing a New Version of `impulse-video`

### Pre-Release Checklist
1. Ensure `main` is green in `.github/workflows/ci.yml`.
2. Update `CHANGELOG.md` with the new version section and date.
3. If bumping `MAJOR` or `MINOR`, add the new `MAJOR.MINOR.x` row to `SECURITY.md` (enforced by `npm run release:check`).
4. Run a local sanity check:
   ```bash
   npm test
   npm run pack:check
   npm run release:check
   ```

### Triggering the Automated Release
Bump the version, create the matching Git tag, and push both to `main`:

```bash
npm version minor   # or: npm version patch / npm version major
git push origin main --follow-tags
```

Pushing a `v*` tag triggers `.github/workflows/release.yml`, which executes three least-privilege jobs in order:
1. **`verify` (`contents: read`):** Validates the pushed tag (`vX.Y.Z`) strictly matches `package.json` `version` (`X.Y.Z`), installs FFmpeg/Poppler/fonts/Chrome, and runs `node bin/impulse.mjs doctor`, `IMPULSE_CHROME_NO_SANDBOX=1 npm test`, `npm run pack:check`, and `npm run release:check`.
2. **`publish` (`id-token: write`, tag pushes only):** Verifies `npm >= 11.5.1` (upgrading to `npm@^11.5.1` if needed), skips cleanly if that version already exists on npm, runs `npm publish --provenance --access public` (or `--tag next` for prereleases) with zero static npm secrets, and polls `npm view` until live.
3. **`github-release` (`contents: write`, tag pushes only):** Runs `gh release create "$TAG" --verify-tag --generate-notes` (idempotently skipping if the release already exists, retryable independently of npm publish).

### Safe Manual Dry-Run
Manual `workflow_dispatch` runs **always** execute as a dry run (the `publish` and `github-release` jobs are strictly gated to pushed `v*` tags):
1. Open **Actions → Release & Publish → Run workflow** on `zuboto-dev/impulse`.
2. Click **Run workflow** — this executes the full `verify` job plus `npm publish --dry-run` without touching npm or GitHub Releases.

---

## 4. Updating and Auto-Deploying `impulse.zuboto.com`

1. Rebuild the static showcase and documentation bundle inside `zuboto-dev/impulse`:
   ```bash
   npm run site:build
   ```
2. Sync the generated `site/` output into your clean checkout of `zuboto-dev/impulse-site`, review `git status` and `git diff`, then commit and push to `main`.
3. `.github/workflows/deploy.yml` runs automatically on every push to `main` (and via manual `workflow_dispatch`):
   - **Static integrity preflight:** Verifies `index.html`, `docs/index.html`, `icon.svg`, `exports/`, and all `12+` `demos/*/player.html` + `slides.html` + `narration.mp3` artifacts exist with zero broken `http://` links and zero hardcoded personal filesystem paths.
   - **Cloudflare Pages deploy:** Stages public site files into a clean temporary directory (excluding `.git` and `.github`) and runs `cloudflare/wrangler-action@v3` with `pages deploy "${{ runner.temp }}/cf-pages-dist" --project-name=impulse --branch=main`.
   - **Live smoke checks:** Verifies `HTTP 200` on `https://impulse.zuboto.com/` and `https://impulse.zuboto.com/docs/`, plus `HTTP 206 Partial Content` on a ranged `demos/*/narration.mp3` audio request (with a retry loop for edge propagation).
