# DigiRise India

Public agency website, marketing utilities, and preserved application rebuild. Production website: [digiriseindia.tech](https://www.digiriseindia.tech/).

## Repository layout

| Path | Responsibility |
| --- | --- |
| `public/` | Canonical static site document root. All existing public URLs remain relative to this directory. |
| `public/css/`, `public/js/` | Shared design and browser behavior. |
| `public/data/` | Existing service, pricing, location, claim and brand registries. |
| `public/tools/` | Tools workbench, standalone tools, engines and tool-specific styles. |
| `public/blog/`, `public/locations/`, `public/industries/`, `public/case-studies/`, `public/compare/` | Existing content and SEO route groups. |
| `public/leads/`, `public/growth-partner-program/` | Existing customer and partner entry points. |
| `public/assets/`, `public/meta/`, `public/.well-known/` | Media, discovery metadata and public policy files. |
| `digirise-india/` | Existing Vite/TypeScript rebuild with API and Prisma source, preserved at its original path; not selected as the canonical website. |
| `docs/audit/`, `docs/history/` | Historical audit and repair evidence; not current release certification. |
| `scripts/legacy/` | Historical maintenance script; do not run without reviewing its hard-coded Windows path. |
| `.github/workflows/` | Repository validation. |
| `.ai-brain.md`, `CHANGELOG.md` | Agent handoff and change history. |

## Local preview

Run from repository root using Python 3:

```sh
python -m http.server 8000 --directory public
```

Open http://localhost:8000/. This only serves static assets; it does not provide the lead API or verify external services.

## Routing and deployment

Serve `public/` at the domain root, **not** at a /public/ URL prefix. Keep the existing URL paths, relative asset links, canonical URLs, sitemap, PWA scope and service worker unchanged. No build step or new dependency is necessary for the static website. Hosting project root/output settings and a preview must be verified before merging or deploying this relocation. Do not serve the repository root or the alternate rebuild by accident.

## Maintenance

Read [.ai-brain.md](.ai-brain.md) before changes. Modify the canonical static site under `public/`; preserve existing route URLs and update dependent data, metadata and cache versions when functionality changes. Do not introduce a framework or duplicate business logic. The nested rebuild is retained for a separately reviewed migration. Historical documentation may describe superseded layouts or claims; verify against current code and live behavior.

## Current limitations

This structural change does not fix existing contact/lead handling, pricing discrepancies, marketing claim verification, tool behavior or backend deployment. Existing site content is preserved byte-for-byte. Do not claim production readiness until runtime tests pass.

Contact: [Email DigiRise](mailto:digiriseindia@gmail.com) · [Instagram](https://www.instagram.com/digiriseindia/)
