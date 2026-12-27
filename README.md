# National Importers Platform — Back Office

Responsive React, Vite, and Material UI prototype for the Tunisian Ministry of Trade importers platform. Arabic opens by default; the language switcher supports Arabic (RTL), French, and English.

## Run locally

```sh
npm install
npm run dev
```

Use the language buttons in the header to switch the interface. The app contains no sample data. The company files list and dossier detail are loaded from the backend; the dashboard, import operations and export have no endpoint yet, so they show zeros, "—" or empty states. A dossier can also be opened directly from its UUID (**Company files** page, or `/dossiers/{uuid}`). No authentication service is connected yet.

## Backend API

Set the base URL with `VITE_API_BASE_URL` (see `.env.example`; defaults to `http://localhost:8080`).

### Dossier list

`GET /api/agent/dossiers?statut=SOUMIS&statut=EN_COURS_VALIDATION&page=0&size=20&sort=dateSoumission,asc` returns a Spring `Page<DossierResumeResponse>` (**Company files** page).

- The status filter offers every `StatutDossier` value. `statut` is repeated for several statuses and omitted for "All statuses". Pages are 0-based and 20 rows by default. The only sort is on the submission date (`sort=dateSoumission,asc|desc`, backend default ascending).
- Filtering, paging and sorting are done by the backend only. The API has no free-text search, institution or period filter, so the page offers none.
- The list query is kept in the URL (`/dossiers?statut=SOUMIS&page=1&sort=dateSoumission,desc`); default values are left out.
- Both `Page` serialisations are accepted (`normalizePage` in `src/api/dossierMapper.ts`): classic (`content`, `totalElements`, `totalPages`, `number`, `size`) and Spring Boot 3.3+ `PagedModel` (`content`, `page: { size, number, totalElements, totalPages }`).
- Rows (`DossierResumeResponse`: `uuid`, `entrepriseUuid`, `raisonSociale`, `matriculeFiscale`, `statut`, `numeroSoumission`, `dateSoumission`) are mapped by `mapDossierSummary`. Columns: legal name, tax ID, submission number, submission date (sortable) and status.
- **`uuid` is null when the dossier has never been opened.** Such a row is listed but its **Open** action is disabled, with a tooltip: the backend has no endpoint yet to open a never-opened dossier, and `entrepriseUuid` (the company id) cannot be used as the dossier id.

### Dossier detail

`GET /api/agent/{uuid}/dossier` returns `DossierDetailResponse` (backend records `DossierDetailDtos`, mirrored in `src/api/dossierDto.ts`). It is called when the dossier page opens and again after each decision. All response-to-UI mapping lives in `mapDossier` (`src/api/dossierMapper.ts`).

- **Tabs:** `infosGenerales` (identity, RNE, CNSS, contact details), `dossierJuridique`, `pointsVente`, `pointsStockage` and `utilisateurs` (legal representatives and delegates).
- **Steps:** `etapes[]` (sorted by `ordre`) gives each tab its status badge, the decision date and the previous correction reason (`commentaire`). A step is matched to its tab strictly by its `EtapeDossier` code. Step names come from `LIBELLES_ETAPE_DOSSIER`; the API `libelle`, then the raw code, are only used for an unknown code.
- **Not yet available:** the RNE `formeJuridique`, `statutRne` and `dirigeant`, and every CNSS field, are always null for now and are shown as "—". A null `synchroniseLe` shows "Never verified".
- **Rented warehouses:** a warehouse with `enLocation: true` and no `contratLocation` shows a "Lease contract missing" warning.
- **Dates:** `Instant` values (ISO-8601) and `LocalDate` values (`YYYY-MM-DD`) are formatted for the current language.
- **Enums:** `src/api/dossier.enums.ts` must stay aligned with the backend Java enums `StatutDossier`, `StatutEtape`, `EtapeDossier` and `StatusAccount` (only `ACTIVE` is known so far). It also holds their fr/ar/en labels; every status pill, badge and filter goes through `libelle()`. A value missing from these tables is shown as its raw code. TypeScript `enum` is not allowed (`erasableSyntaxOnly`), so each enum is a const object plus a type of the same name.
- **Documents:** `DocumentResponse` has no URL, so the name, type and size are shown, but the download button stays disabled. The download URL builder is `documentDownloadUrl` in `src/api/agentDossiers.ts` (TODO).

### Dossier decisions

The agent's decisions (tab **My decision**) are sent to:

| Button | Endpoint | Body |
| --- | --- | --- |
| Validate | `POST /api/agent/dossiers/{uuid}/valider` | `{ "commentaire": "..." }` (optional) |
| Reject | `POST /api/agent/dossiers/{uuid}/rejeter` | `{ "motif": "..." }` (required, final) |
| Request corrections | `POST /api/agent/dossiers/{uuid}/corriger` | `{ "etapes": [{ "etape": "POINTS_VENTE", "motif": "..." }], "commentaire": "..." }` |

The correction dialog lists the steps returned in `etapes[]` and sends their `etape` codes. Only if the response has no `etapes` does it fall back to the 5 `EtapeDossier` values.

Decisions are possible on `SOUMIS` and `EN_COURS_VALIDATION` dossiers. They are locked on `VALIDE` and `REJETE` (final), `A_CORRIGER` (with the representative) and `BROUILLON` (not submitted yet). An unknown status is not locked: the backend has the last word.

### Mock API

`npm run mock` starts a dependency-free mock of these endpoints on `http://127.0.0.1:8080` (`mock/server.mjs`): 45 dossiers covering every `StatutDossier`, some never opened, with the classic `Page` serialisation, or `MOCK_PAGE_FORMAT=paged npm run mock` for `PagedModel`. It also simulates errors: dossier `broken` and the status filter `BROKEN` return 500.

## Routes

| Path | Page |
| --- | --- |
| `/` | Dashboard |
| `/dossiers` | Company files: paged list with status filter (`?statut=…&page=…&size=…&sort=dateSoumission,desc`), plus open by UUID |
| `/dossiers/{uuid}` | Dossier detail |
| `/operations` | Import operations |

Routing uses the browser History API (`src/routing.ts`). `npm run dev` and `npm run preview` already serve `index.html` for every path; a production web server must do the same (SPA fallback), otherwise reloading `/dossiers/{uuid}` returns a 404.

## Project structure

```text
src/
  App.tsx              App shell: theme, RTL cache, routing, layout, snackbar
  routing.ts           History-based routes (/, /dossiers?query, /dossiers/{uuid}, /operations)
  types.ts             Shared view types (DossierView, DossierSummaryView, PageView…)
  format.ts            Locale-aware date, file size and content type formatting
  dossierSteps.ts      Step names (from the enums) and descriptions of the 5 tabs
  statusDisplay.ts     Status labels (libelle) and colour tones
  i18n.ts              Translations (ar / fr / en)
  i18nContext.ts       I18nContext and useI18n() hook (language, rtl, t)
  api/                 Backend client: dossier list + detail GET, decisions, DTOs, enums, mappers, error messages
  hooks/useDossier.ts  Loads a dossier (loading / error / not found / refresh after a decision)
  hooks/useDossierList.ts  Loads a list page; URL query parsing/serialisation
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
