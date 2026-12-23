## Description

Briefly describe the change and the issue it resolves.

## Checklist

- [ ] Scoped feature/fix branch targeting `main` (no direct push to `main`)
- [ ] `node scripts/ci/scan-secrets.js` passed
- [ ] Frontend lint + `node:test` suite passed (`npm run lint --workspace=frontend`, `npm run test --workspace=frontend`)
- [ ] Backend lint + `node:test` suite passed (`npm run lint --workspace=backend`, `npm run test --workspace=backend`)
- [ ] `npm run build --workspace=frontend` succeeded
- [ ] `npm audit --omit=dev --audit-level=high` clean across root, frontend, backend
- [ ] `AGENTS.md` / `llms.txt` / `llms-full.txt` / `README.md` updated if endpoints or behavior changed
- [ ] Conventional Commit message (`feat(area):`, `fix(area):`, `chore(area):`, `docs(area):`)
- [ ] Ready for `@ongunakaycom` review & merge (only `@ongunakaycom` merges into `main`)

## Related

- Issue: #______
- Ruleset: `main-enterprise-protection` (PR required, code-owner review, status checks)
