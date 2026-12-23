# Contributors

| Role | GitHub | Contribution |
|------|--------|--------------|
| Creator, Principal Architect & Maintainer | [@ongunakaycom](https://github.com/ongunakaycom) | Project founder, monorepo architecture, backend API, SEO/GEO, CI/devsecops |

## Adding a recognized contributor

Repository access is managed with `scripts/github/manage-contributors.sh`:

```bash
# Write access: push feature branches and open Pull Requests (default)
./scripts/github/manage-contributors.sh <github_username> push

# Triage: label and categorize issues and Pull Requests
./scripts/github/manage-contributors.sh <github_username> triage

# Maintain: repository write access without admin rights
./scripts/github/manage-contributors.sh <github_username> maintain
```

**Admin rights and merge authority into `main` belong exclusively to repository owner `@ongunakaycom`.** `admin` is never assigned to collaborators — all changes enter `main` through a Pull Request reviewed and merged by `@ongunakaycom`.
