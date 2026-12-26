# National Importers Platform — Back Office

Responsive React, Vite, and Material UI prototype for the Tunisian Ministry of Trade importers platform. Arabic opens by default; the language switcher supports Arabic (RTL), French, and English.

## Run locally

```sh
npm install
npm run dev
```

Use the language buttons in the header to switch the interface. The demo includes dashboard reporting and CSV export, company dossier review, and import-operation assignment, product review, correction requests, decisions, and history. Records are local sample data and no authentication is connected; only the company dossier decisions below call the backend.

## Backend API

The agent's company dossier decisions (tab **My decision**) are sent to the backend. Set the base URL with `VITE_API_BASE_URL` (see `.env.example`; defaults to `http://localhost:8080`):

| Button | Endpoint | Body |
| --- | --- | --- |
| Validate | `POST /api/agent/dossiers/{uuid}/valider` | `{ "commentaire": "..." }` (optional) |
| Reject | `POST /api/agent/dossiers/{uuid}/rejeter` | `{ "motif": "..." }` (required, final) |
| Request corrections | `POST /api/agent/dossiers/{uuid}/corriger` | `{ "etapes": [{ "etape": "POINTS_VENTE", "motif": "..." }], "commentaire": "..." }` |

Step codes are defined in `src/api/agentDossiers.ts`. `INFOS_JURIDIQUES` and `POINTS_VENTE` are confirmed. `INFOS_GENERALES`, `DEPOTS_STOCKAGE` and `DELEGUES` are assumed and must be checked against the backend. The sample dossiers use placeholder UUIDs.

## Project structure

```text
src/
  App.tsx              App shell: theme, RTL cache, navigation state, layout, snackbar
  types.ts             Shared types (Status, Page, CompanyRecord, OperationRecord…)
  i18n.ts              Translations (ar / fr / en)
  i18nContext.ts       I18nContext and useI18n() hook (language, rtl, t)
  api/                 Backend client (agent dossier decisions)
  data/                Local sample data
  pages/               One file per menu page and detail view
  components/          Shared UI widgets (BrandLogo, LanguageSwitch, StatusPill…)
  components/layout/   Header: navy top bar + horizontal navigation (☰ menu on mobile)
  assets/logo.jpeg     Official Ministry of Commerce logo (also used as favicon from public/)
  components/dialogs/  Export, dossier decision and operation decision dialogs
```

## Design

The UI follows the logo-inspired palette: navy `#18263d` / `#24344f`, gold `#e6ad20` / `#fbf3d9`,
red `#c73a32`, ink `#172033`, muted `#6d7481`, line `#e6e8ec`, surface `#f4f6f8` (CSS variables in
`src/App.css`, MUI theme in `src/App.tsx`). Fonts: Manrope, with Noto Kufi Arabic first in RTL.

## Checks

```sh
npm run lint
npm run build
```
