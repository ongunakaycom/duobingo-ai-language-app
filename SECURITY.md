# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| main    | :white_check_mark: |
| < 1.0   | :x:                |

## Reporting a Vulnerability

We take the security of **duobingo-ai-language-app** seriously. If you discover a security vulnerability, please report it to us responsibly.

### How to report

1. **Do not** open a public GitHub issue for security vulnerabilities.
2. Email the maintainer at **[ongun@akay.com](mailto:ongun@akay.com)** with the subject line `SECURITY: duobingo-ai-language-app`.
3. Include as much detail as you can:
   - Description of the vulnerability
   - Steps to reproduce
   - Affected components (frontend `frontend/`, backend `backend/`, or CI/CD workflows)
   - Suggested fix or mitigation (optional)

### What to expect

- We will acknowledge receipt of your report within **5 business days**.
- We will investigate and provide an initial assessment within **10 business days**.
- If the report is valid, we will work on a fix and credit you in the release notes (unless you prefer to remain anonymous).

## Scope

In scope:
- `frontend/` — Vue 3 + Vite application
- `backend/` — Express / Vercel serverless API
- `.github/workflows/` — GitHub Actions CI/CD pipelines
- Public API surface exposed by the backend

Out of scope:
- Issues in third-party dependencies (handled via Dependabot and npm audit)
- Self-hosted infrastructure you operate yourself

## Security Measures in Place

- **Dependabot**: Weekly dependency updates for `frontend/` and `backend/`, plus monthly GitHub Actions updates.
- **npm audit**: Runs on every push and pull request to `main` (CI job `security-audit`).
- **Gitleaks**: Secret scanning of Git history on every push and pull request (CI job `gitleaks`).
- **Trivy**: Filesystem vulnerability scan on every push and pull request (CI job `trivy`).
- **Dependency Review**: Blocks high-severity vulnerable/malicious packages from being merged (CI job `dependency-review`).
- **Zizmor**: GitHub Actions workflow hardening on every push and pull request (CI job `workflow-hardening`).
- **Code scanning**: Gitleaks SARIF results uploaded to GitHub Security tab.

## Disclosure Policy

We follow coordinated vulnerability disclosure. We will not take legal action against researchers who:
- Act in good faith
- Avoid privacy violations, data destruction, or service interruption
- Give us reasonable time to remediate before public disclosure

## Contact

- Maintainer: **ONGUN AKAY**
- Email: [ongun@akay.com](mailto:ongun@akay.com)
- Repository: https://github.com/ongunakaycom/duobingo-ai-language-app
