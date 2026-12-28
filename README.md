# National Importers Platform — Back Office

Responsive React, Vite, and Material UI prototype for the Tunisian Ministry of Trade importers platform. Arabic opens by default; the language switcher supports Arabic (RTL), French, and English.

## Run locally

```sh
npm install
npm run dev
```

Use the language buttons in the header to switch the interface. The app contains no sample data. The company files list and dossier detail are loaded from the backend; the dashboard, import operations and export have no endpoint yet, so they show zeros, "—" or empty states. A dossier can also be opened directly from its UUID (**Company files** page, or `/dossiers/{uuid}`). Every page except `/login` requires signing in (see **Authentication**).

## Backend API

Set the base URL with `VITE_API_BASE_URL` (see `.env.example`; defaults to `http://localhost:8080`).

Every list, detail and decision call goes through `request()` in `src/api/httpClient.ts`, which adds `Authorization: <tokenType> <accessToken>` (the backend sends `Bearer`; `Bearer` is also used when `tokenType` is empty) and handles the token refresh (see **Authentication**).

### Authentication

`src/api/authApi.ts` calls the three endpoints with `src/api/transport.ts` directly, so they never trigger a refresh themselves:

| Endpoint | Body | Response |
| --- | --- | --- |
| `POST /api/backoffice/auth/login` | `{ "identifier": "...", "password": "..." }` (username or e-mail) | `{ accessToken, refreshToken, tokenType, expiresIn, profil }` |
| `POST /api/backoffice/auth/refresh` | `{ "refreshToken": "..." }` | assumed to be the login shape; a missing `refreshToken` keeps the current one |
| `POST /api/backoffice/auth/logout` | `{ "refreshToken": "..." }` (+ `Authorization` if present) | nothing; always OK |

`profil` is `ProfilBackofficeResponse` (`uuid`, `username`, `email`, `role`, `institution`, `toutesInstitutions`).

- **Roles:** `RoleType` and `Institution` (`INSSPA`, `COMMERCE`, `INDUSTRY`), with their fr/ar/en labels, are in `src/api/auth.enums.ts`. Only the roles in `ROLES_BACKOFFICE_AUTORISES` (`AGENT`, `VALIDATEUR`) may sign in. Every other role is refused after the login call (nothing is stored) and after each refresh (the session is closed). An unknown institution code is shown raw.
- **Session:** tokens, expiry time (now + `expiresIn` seconds) and profile are kept in `sessionStorage` (`src/auth/session.ts`), restored on reload and cleared on sign-out.
- **Refresh** (`src/auth/renewal.ts`): proactively 30 s before expiry (halfway through the validity when it is under a minute), and on any 401 from an API call, which is then retried once. Concurrent 401s share a single refresh call. The new tokens and profile replace the stored ones, and the role is checked again.
- **Refresh failures:** the session is cleared and the app goes to `/login?redirect=<requested page>` with a message:
  - `SESSION_EXPIREE`, any other 401 and any other 4xx: "session expired";
  - `PORTAIL_BACKOFFICE_REFUSE` (403): "your profile no longer gives access to the back-office";
  - `COMPTE_SANS_INSTITUTION` (403): "your account is no longer attached to an institution".

  The JSON field carrying the error code is not specified: `readErrorCode` (`src/api/transport.ts`) takes the first of `code`, `error`, `erreur` and `message` whose value is an UPPER_SNAKE_CASE code. A network error or 5xx during a refresh does not sign out: a warning is shown, the session is kept and the refresh is retried every 15 s (or on the next API call). A request that gets a 401 again after a successful refresh closes the session.
- **Sign-out:** the local tokens are cleared at once, then `POST /logout` is sent; its result and errors are ignored.
- **Login errors:** 400/401 = invalid credentials, network error, 5xx and other statuses each have a message in the 3 languages.
- **Header:** shows the username, the role label and the institution (short label, full name in the tooltip), or "All institutions" when `toutesInstitutions` is true.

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

The mock implements login, refresh (single-use refresh tokens, rotated on each refresh) and logout, and requires `Authorization: Bearer <token>` on `/api/agent/**` (401 otherwise). **Mock-only test accounts** (password `Mock@2026` for all, sign in with the username or the e-mail; they do not exist on the real backend):

| Username | Role | Institution | Behaviour |
| --- | --- | --- | --- |
| `validateur` | `VALIDATEUR` | `COMMERCE` | normal |
| `agent` | `AGENT` | `INSSPA` | normal |
| `agentIndustrie` | `AGENT` | `INDUSTRY` | normal |
| `superadmin` | `SUPER_ADMIN` | null, `toutesInstitutions: true` | refused at login |
| `importateur` | `IMPORTATEUR` | null | refused at login |
| `suspendu` | `AGENT` | `COMMERCE` | refresh fails: 401 `{ "code": "SESSION_EXPIREE" }`, all its sessions closed |
| `roleRetire` | `VALIDATEUR` | `COMMERCE` | refresh fails: 403 `{ "error": "PORTAIL_BACKOFFICE_REFUSE" }` |
| `sansInstitution` | `AGENT` | `COMMERCE` | refresh fails: 403 `{ "erreur": "COMPTE_SANS_INSTITUTION" }` |
| `roleModifie` | `AGENT` | `COMMERCE` | refresh succeeds but returns role `DELEGUE` (refused by the front) |

The identifier `error500` returns a 500. `MOCK_TOKEN_TTL=6 npm run mock` shortens the token validity (seconds, default 3600) to watch the proactive refresh. `POST /__mock/expire-access-tokens` (mock only) forgets every access token while keeping the refresh tokens, to try the 401 → refresh → retry path; the error accounts fail on their first refresh.

## Routes

| Path | Page |
| --- | --- |
| `/login` | Sign-in (`?redirect=/dossiers/{uuid}` reopens that page afterwards) |
| `/` | Dashboard |
| `/dossiers` | Company files: paged list with status filter (`?statut=…&page=…&size=…&sort=dateSoumission,desc`), plus open by UUID |
| `/dossiers/{uuid}` | Dossier detail |
| `/operations` | Import operations |

Routing uses the browser History API (`src/routing.ts`). `npm run dev` and `npm run preview` already serve `index.html` for every path; a production web server must do the same (SPA fallback), otherwise reloading `/dossiers/{uuid}` returns a 404.

## Project structure

```text
src/
  App.tsx              App shell: theme, RTL cache, routing, layout, snackbar
  routing.ts           History-based routes (/, /dossiers?query, /dossiers/{uuid}, /operations, /login?redirect)
  auth/session.ts      Session store (sessionStorage), expiry, Authorization header
  auth/renewal.ts      Token refresh (single-flight, error codes) and sign-out
  types.ts             Shared view types (DossierView, DossierSummaryView, PageView…)
  format.ts            Locale-aware date, file size and content type formatting
  dossierSteps.ts      Step names (from the enums) and descriptions of the 5 tabs
  statusDisplay.ts     Status labels (libelle) and colour tones
  i18n.ts              Translations (ar / fr / en)
  i18nContext.ts       I18nContext and useI18n() hook (language, rtl, t)
  api/                 Backend client: transport + HTTP client (token, refresh on 401), login/refresh/logout, dossier list + detail GET, decisions, DTOs, enums, mappers, error messages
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
