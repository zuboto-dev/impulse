# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `1.1.x` | Active support & security fixes |
| `1.0.x` | Security fixes |
| `< 1.0.0` | Pre-release / unsupported |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report vulnerabilities privately through GitHub Security Advisories:

- **GitHub Security Advisories:** `https://github.com/zuboto-dev/impulse/security/advisories/new` *(if you maintain a fork or mirror, use your repository's private security advisory channel)*

Please include:
1. Affected Impulse version (`node bin/impulse.mjs doctor` or `package.json` version) and Node.js version.
2. Clear reproduction steps, minimal input (`topic.json`, report file, or generated scene), and impact assessment.
3. Any suggested mitigation or patch if available.

### Response Timeline
- **Acknowledgement:** within 72 hours.
- **Triage & confirmation:** within 7 days.
- **Coordinated disclosure:** we will work with reporters to verify a fix and publish a patch release before public disclosure.

## Security Architecture & Deployment Guidance

Impulse is designed with strict client-side and CLI security invariants:

- **Self-Contained Output & CSP Guidance:** By default, generated `player.html`, `slides.html`, and `pharos_embed.json` bundles make zero external network requests, load zero CDN scripts or webfonts, and contain zero literal `http://` or `https://` URLs inside `<script>` blocks or SVG namespace strings (unless a caller explicitly passes external URLs via `--audio-src` or `--asset-url`). Because standalone `player.html` and `slides.html` embed self-contained inline `<script>` blocks, `<style>` blocks, and inline `style` attributes, deployments serving them under strict `Content-Security-Policy` headers should authorize those via CSP script/style hashes, nonces, or `'unsafe-inline'` (`script-src`, `style-src`, `style-src-attr`), or mount `pharos_embed.json` inside a host app using nonced script injection.
- **No Shell Interpolation for Tool Subprocesses:** Local tools (`ffmpeg`, `ffprobe`, Headless Chrome/Chromium, agent CLIs) are invoked via `execFileSync` / `spawn` argument arrays rather than shell-interpolated strings.
- **Zero Silent Paid API Calls:** Impulse never silently sends prompts or frames to remote Vision/LLM REST APIs unless explicitly configured by the user.
- **Chrome Sandbox Enabled by Default (`IMPULSE_CHROME_NO_SANDBOX=1` Opt-In Only):** During build, ingestion (`--from`), and export, Impulse executes scene JavaScript inside local Headless Chrome with Chrome's OS sandbox **enabled by default on desktop** so untrusted `--from` inputs remain sandboxed. Passing `--no-sandbox` to Chrome is strictly opt-in via `IMPULSE_CHROME_NO_SANDBOX=1` (or `CI=true`) for unprivileged Linux CI/container environments. If you deploy Impulse as a multi-tenant service accepting untrusted inputs or custom scene code, additionally isolate execution inside a hardened container with restricted filesystem and network egress.
