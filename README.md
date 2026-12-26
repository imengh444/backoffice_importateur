# National Importers Platform — Back Office

Responsive React, Vite, and Material UI prototype for the Tunisian Ministry of Trade importers platform. Arabic opens by default; the language switcher supports Arabic (RTL), French, and English.

## Run locally

```sh
npm install
npm run dev
```

Use the language buttons in the header to switch the interface. The app contains no sample data: the dashboard, company files list, import operations and export have no backend endpoint yet, so they show zeros, "—" or empty states. A company dossier is opened from its UUID (**Company files** page, or directly at `/dossiers/{uuid}`) and loaded from the backend. No authentication service is connected yet.

## Backend API

Set the base URL with `VITE_API_BASE_URL` (see `.env.example`; defaults to `http://localhost:8080`).

### Dossier detail

`GET /api/agent/{uuid}/dossier` returns the dossier and its 5 steps (general information, legal information, points of sale, storage warehouses, delegates). It is called when the dossier page opens and again after each decision.

The response contract is not documented yet. The assumed shape is in `src/api/dossierDto.ts`, and all response-to-UI mapping lives in a single function, `mapDossier` in `src/api/dossierMapper.ts`: adjust those two files once the real contract is known. Missing fields show "—", and a step absent from `etapes` is flagged in the UI.

### Dossier decisions

The agent's decisions (tab **My decision**) are sent to:

| Button | Endpoint | Body |
| --- | --- | --- |
| Validate | `POST /api/agent/dossiers/{uuid}/valider` | `{ "commentaire": "..." }` (optional) |
| Reject | `POST /api/agent/dossiers/{uuid}/rejeter` | `{ "motif": "..." }` (required, final) |
| Request corrections | `POST /api/agent/dossiers/{uuid}/corriger` | `{ "etapes": [{ "etape": "POINTS_VENTE", "motif": "..." }], "commentaire": "..." }` |

Step codes are defined in `src/api/agentDossiers.ts`. `INFOS_JURIDIQUES` and `POINTS_VENTE` are confirmed. `INFOS_GENERALES`, `DEPOTS_STOCKAGE` and `DELEGUES` are assumed and must be checked against the backend.

## Routes

| Path | Page |
| --- | --- |
| `/` | Dashboard |
| `/dossiers` | Company files (open a dossier by UUID) |
| `/dossiers/{uuid}` | Dossier detail |
| `/operations` | Import operations |

Routing uses the browser History API (`src/routing.ts`). `npm run dev` and `npm run preview` already serve `index.html` for every path; a production web server must do the same (SPA fallback), otherwise reloading `/dossiers/{uuid}` returns a 404.

## Project structure

```text
src/
  App.tsx              App shell: theme, RTL cache, routing, layout, snackbar
  routing.ts           History-based routes (/, /dossiers, /dossiers/{uuid}, /operations)
  types.ts             Shared types (Status, Page, DossierView and its 5 steps…)
  i18n.ts              Translations (ar / fr / en)
  i18nContext.ts       I18nContext and useI18n() hook (language, rtl, t)
  api/                 Backend client: dossier GET + decisions, assumed DTOs, mapper, error messages
  hooks/useDossier.ts  Loads a dossier (loading / error / not found / refresh after a decision)
  pages/               One file per menu page and detail view
  components/          Shared UI widgets (BrandLogo, LanguageSwitch, StatusPill…)
  components/layout/   Header: navy top bar + horizontal navigation (☰ menu on mobile)
  assets/logo.jpeg     Official Ministry of Commerce logo (also used as favicon from public/)
  components/dialogs/  Export and dossier decision dialogs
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
