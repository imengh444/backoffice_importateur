// Development mock of the agent API (no dependency): `npm run mock`, then `npm run dev`.
// MOCK_PORT (default 8080), MOCK_PAGE_FORMAT=paged (Spring Boot 3.3+ PagedModel instead of the classic Page)
// and MOCK_TOKEN_TTL (access-token validity in seconds, default 3600).
// POST /api/backoffice/auth/login, /refresh (with rotation) and /logout; every /api/agent/** call requires
// `Authorization: Bearer <token>` (401 otherwise). POST /__mock/expire-access-tokens forgets all access tokens.
// The response shapes follow DossierDetailDtos and DossierResumeResponse; enum values follow src/api/dossier.enums.ts.
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'

const port = Number(process.env.MOCK_PORT ?? 8080)
const pagedModel = process.env.MOCK_PAGE_FORMAT === 'paged'
const tokenTtl = Math.max(1, Number(process.env.MOCK_TOKEN_TTL ?? 3600) || 3600)

// Mock-only test accounts (see README). Sign in with the username or the e-mail (case-insensitive).
// `refresh` makes POST /api/backoffice/auth/refresh fail (or change the role) for that account, to test each case.
const MOCK_PASSWORD = 'Mock@2026'
const accounts = [
  { username: 'validateur', email: 'validateur@commerce.gov.tn', role: 'VALIDATEUR', institution: 'COMMERCE' },
  { username: 'agent', email: 'agent@insspa.gov.tn', role: 'AGENT', institution: 'INSSPA' },
  { username: 'agentIndustrie', email: 'agent@industrie.gov.tn', role: 'AGENT', institution: 'INDUSTRY' },
  { username: 'superadmin', email: 'superadmin@commerce.gov.tn', role: 'SUPER_ADMIN', institution: null, toutesInstitutions: true },
  { username: 'importateur', email: 'importateur@example.tn', role: 'IMPORTATEUR', institution: null },
  // 401, account suspended: every session of the account is closed. Error code in `code`.
  { username: 'suspendu', email: 'suspendu@commerce.gov.tn', role: 'AGENT', institution: 'COMMERCE', refresh: [401, { code: 'SESSION_EXPIREE', message: 'Compte suspendu' }] },
  // 403, role no longer a back-office role. Error code in `error`.
  { username: 'roleRetire', email: 'roleretire@commerce.gov.tn', role: 'VALIDATEUR', institution: 'COMMERCE', refresh: [403, { error: 'PORTAIL_BACKOFFICE_REFUSE', message: 'Portail back-office refusé' }] },
  // 403, institution removed. Error code in `erreur`.
  { username: 'sansInstitution', email: 'sansinstitution@commerce.gov.tn', role: 'AGENT', institution: 'COMMERCE', refresh: [403, { erreur: 'COMPTE_SANS_INSTITUTION', message: 'Compte sans institution' }] },
  // The refresh succeeds but returns a role that the front refuses (client-side re-check).
  { username: 'roleModifie', email: 'rolemodifie@commerce.gov.tn', role: 'AGENT', institution: 'COMMERCE', refreshRole: 'DELEGUE' },
].map((account, index) => ({ toutesInstitutions: false, ...account, uuid: `22222222-0000-4000-8000-${String(index).padStart(12, '0')}` }))
const backofficeRoles = new Set(['AGENT', 'VALIDATEUR'])
// accessToken -> { account, role, expiresAt, refreshToken }; refreshToken -> { account }
const accessTokens = new Map()
const refreshTokens = new Map()

const closeSession = (refreshToken) => {
  refreshTokens.delete(refreshToken)
  for (const [token, entry] of accessTokens) if (entry.refreshToken === refreshToken) accessTokens.delete(token)
}

const issueTokens = (account, role = account.role) => {
  const accessToken = randomUUID()
  const refreshToken = randomUUID()
  refreshTokens.set(refreshToken, { account })
  accessTokens.set(accessToken, { account, role, expiresAt: Date.now() + tokenTtl * 1000, refreshToken })
  const { uuid, username, email, institution, toutesInstitutions } = account
  return [200, { accessToken, refreshToken, tokenType: 'Bearer', expiresIn: tokenTtl, profil: { uuid, username, email, role, institution, toutesInstitutions } }]
}

const login = (body) => {
  const identifier = typeof body?.identifier === 'string' ? body.identifier.trim().toLowerCase() : ''
  if (!identifier || typeof body?.password !== 'string' || !body.password) return [400, { message: 'identifier et password sont obligatoires' }]
  if (identifier === 'error500') return [500, { message: 'Erreur simulée' }]
  const account = accounts.find((candidate) => candidate.username.toLowerCase() === identifier || candidate.email === identifier)
  if (!account || body.password !== MOCK_PASSWORD) return [401, { message: 'Identifiants invalides' }]
  return issueTokens(account)
}

/** Rotation: the refresh token is single-use; a new access token and refresh token are issued. */
const refresh = (body) => {
  const token = typeof body?.refreshToken === 'string' ? body.refreshToken : ''
  if (!token) return [400, { message: 'refreshToken est obligatoire' }]
  const entry = refreshTokens.get(token)
  if (!entry) return [401, { code: 'SESSION_EXPIREE', message: 'Session expirée' }]
  const { account } = entry
  closeSession(token)
  if (account.refresh) {
    // Suspended account: all its sessions are closed.
    if (account.refresh[1].code === 'SESSION_EXPIREE') {
      for (const [other, value] of refreshTokens) if (value.account === account) closeSession(other)
    }
    return account.refresh
  }
  return issueTokens(account, account.refreshRole)
}

const logout = (body) => {
  if (typeof body?.refreshToken === 'string') closeSession(body.refreshToken)
  return [204]
}

/** null when the Bearer token is valid for the back-office, else [status, body]. */
const authFailure = (req) => {
  const [, token] = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization ?? '') ?? []
  const entry = token && accessTokens.get(token)
  if (!entry || entry.expiresAt <= Date.now()) return [401, { message: 'Authentification requise' }]
  if (!backofficeRoles.has(entry.role)) return [403, { message: 'Accès refusé' }]
  return null
}

const doc = (code, nom, contentType = 'application/pdf', taille = 245_760) => ({ code, nom, contentType, taille })
const etape = (etape, ordre, libelle, statut = 'EN_ATTENTE', commentaire = null) => ({ etape, ordre, libelle, statut, commentaire, dateDecision: commentaire ? '2026-05-02T09:15:00Z' : null })

const companies = [
  ['Société Méditerranéenne d’Import', 'SMI', '1234567A/M/A/000', 'B01234562020'],
  ['Atlas Trading SARL', 'Atlas', '7654321B/P/M/000', 'B07654322019'],
  ['Carthage Distribution', null, '1112223C/A/M/000', 'B01112232021'],
  ['Sahel Food Import', 'Sahel Food', '4445556D/N/M/000', 'B04445562018'],
]
const statuses = ['SOUMIS', 'EN_COURS_VALIDATION', 'A_CORRIGER', 'VALIDE', 'REJETE', 'BROUILLON']

// 45 dossiers so that paging, filters and sorting can be exercised. Every 7th one has never been opened (uuid null).
const dossiers = Array.from({ length: 45 }, (_, index) => {
  const [raisonSociale, nomCommercial, matriculeFiscale, numRegistre] = companies[index % companies.length]
  const uuid = index === 0 ? '3f2c8e61-5b7a-4d0e-9c41-8a6f1b2d7e90' : index % 7 === 3 ? null : `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`
  return {
    // DossierResumeResponse
    uuid,
    entrepriseUuid: `11111111-0000-4000-8000-${String(index).padStart(12, '0')}`,
    raisonSociale: index === 0 ? raisonSociale : `${raisonSociale} ${index}`,
    matriculeFiscale,
    statut: index === 0 ? 'SOUMIS' : statuses[index % statuses.length],
    numeroSoumission: 1000 + index,
    dateSoumission: new Date(Date.UTC(2026, 0, 2 + index, 8 + (index % 9), 30)).toISOString(),
    // Only used by the detail response.
    nomCommercial,
    numRegistre,
  }
})
const resume = ({ uuid, entrepriseUuid, raisonSociale, matriculeFiscale, statut, numeroSoumission, dateSoumission }) =>
  ({ uuid, entrepriseUuid, raisonSociale, matriculeFiscale, statut, numeroSoumission, dateSoumission })

const detail = (summary) => ({
  uuid: summary.uuid,
  statut: summary.statut,
  numeroSoumission: summary.numeroSoumission,
  dateSoumission: summary.dateSoumission,
  etapes: (summary.etapes ??= summary.statut === 'BROUILLON'
    ? [
        etape('INFOS_GENERALES', 1, 'Informations générales'),
        etape('INFOS_JURIDIQUES', 2, 'Dossier juridique'),
        etape('POINTS_VENTE', 3, 'Points de vente', 'NON_SOUMISE'),
        etape('DEPOTS_STOCKAGE', 4, 'Points de stockage', 'NON_SOUMISE'),
        etape('DELEGUES', 5, 'Utilisateurs délégués', 'NON_SOUMISE'),
      ]
    : [
        etape('INFOS_GENERALES', 1, 'Informations générales', 'VALIDEE'),
        etape('INFOS_JURIDIQUES', 2, 'Dossier juridique', 'A_CORRIGER', 'Les statuts sont illisibles'),
        etape('POINTS_VENTE', 3, 'Points de vente'),
        etape('DEPOTS_STOCKAGE', 4, 'Points de stockage'),
        etape('DELEGUES', 5, 'Utilisateurs délégués'),
      ]),
  infosGenerales: {
    entrepriseUuid: summary.entrepriseUuid,
    raisonSociale: summary.raisonSociale,
    nomCommercial: summary.nomCommercial,
    matriculeFiscale: summary.matriculeFiscale,
    numRegistre: summary.numRegistre,
    rne: { synchroniseLe: '2026-04-28T10:42:00Z', formeJuridique: null, statutRne: null, dirigeant: null, adresseSiegeFr: '12 rue de Marseille, 1000 Tunis', adresseSiegeAr: '12 نهج مرسيليا، 1000 تونس' },
    cnss: { synchroniseLe: null, numeroAffiliation: null, statutAffiliation: null, effectifDeclare: null },
    coordonnees: { email: 'contact@example.tn', telephone: '+216 71 000 000', siteWeb: 'https://example.tn', adresse: '12 rue de Marseille', ville: 'Tunis', codePostal: '1000' },
  },
  dossierJuridique: {
    statuts: doc('STATUTS', 'statuts.pdf'),
    participationEtrangere: 'OUI',
    participationSuperieure50: 'NON',
    nationaliteGerant: 'Tunisienne',
    autorisationBanqueCentrale: doc('AUTORISATION_BCT', 'autorisation-bct.pdf', 'application/pdf', 1_048_576),
    carteCommercant: doc('CARTE_COMMERCANT', 'carte.jpg', 'image/jpeg', 512_000),
    typesProduits: ['Produits alimentaires', 'Électroménager'],
    departements: ['Ministère du Commerce', 'Douane'],
  },
  pointsVente: [
    { uuid: 'pv-1', gouvernorat: 'Tunis', delegation: 'Bab Bhar', localite: 'Lafayette', adresse: '5 avenue de Paris', codePostal: '1000', nomResponsable: 'Sami Ben Ali', cinResponsable: '01234567', telephoneResponsable: '+216 98 000 000' },
  ],
  pointsStockage: [
    { uuid: 'ps-1', gouvernorat: 'Ben Arous', delegation: 'Radès', localite: 'Zone industrielle', adresse: 'Lot 14', codePostal: '2040', nomResponsable: 'Nadia Trabelsi', cinResponsable: '07654321', telephoneResponsable: '+216 97 000 000', typeDepot: 'SEC', enLocation: true, contratLocation: null },
    { uuid: 'ps-2', gouvernorat: 'Sfax', delegation: 'Sfax Sud', localite: 'Port', adresse: 'Quai 3', codePostal: '3000', nomResponsable: null, cinResponsable: null, telephoneResponsable: null, typeDepot: 'FRIGORIFIQUE', enLocation: true, contratLocation: doc('CONTRAT_LOCATION', 'bail.pdf') },
  ],
  utilisateurs: {
    representantsLegaux: [
      { uuid: 'rl-1', nomPrenomLatin: 'Mohamed Gharbi', nomPrenomArabe: 'محمد الغربي', fonction: 'Gérant', email: 'm.gharbi@example.tn', telephone: '+216 20 000 000', statut: 'ACTIVE', identiteCertifiee: true, nationalite: null, numeroPasseport: null, passeport: null },
      { uuid: 'rl-2', nomPrenomLatin: 'Jean Dupont', nomPrenomArabe: null, fonction: 'Co-gérant', email: 'j.dupont@example.fr', telephone: '+33 6 00 00 00 00', statut: 'EN_ATTENTE_ACTIVATION', identiteCertifiee: false, nationalite: 'Française', numeroPasseport: '19FR12345', passeport: doc('PASSEPORT', 'passeport.pdf') },
    ],
    delegues: [
      { uuid: 'dl-1', nomPrenomLatin: 'Leila Mansour', nomPrenomArabe: 'ليلى منصور', email: 'l.mansour@example.tn', fonction: 'Responsable import', statut: 'ACTIVE', dateDebut: '2026-01-15', dateFin: '2026-12-31' },
    ],
  },
})

const send = (res, status, body) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  })
  res.end(body === undefined ? '' : JSON.stringify(body))
}

const readBody = (req) => new Promise((resolve) => {
  let raw = ''
  req.on('data', (chunk) => { raw += chunk })
  req.on('end', () => {
    try { resolve(raw ? JSON.parse(raw) : {}) } catch { resolve(null) }
  })
})

const listPage = (url) => {
  const statuts = new Set(url.searchParams.getAll('statut'))
  const page = Math.max(0, Number.parseInt(url.searchParams.get('page') ?? '0', 10) || 0)
  const size = Math.max(1, Number.parseInt(url.searchParams.get('size') ?? '20', 10) || 20)
  const [field = 'dateSoumission', direction = 'asc'] = (url.searchParams.get('sort') ?? '').split(',')
  const rows = dossiers
    .filter((dossier) => statuts.size === 0 || statuts.has(dossier.statut))
    .sort((a, b) => String(a[field]).localeCompare(String(b[field])) * (direction === 'desc' ? -1 : 1))
  const content = rows.slice(page * size, page * size + size).map(resume)
  const totalPages = Math.ceil(rows.length / size)
  return pagedModel
    ? { content, page: { size, number: page, totalElements: rows.length, totalPages } }
    : { content, pageable: { pageNumber: page, pageSize: size }, totalElements: rows.length, totalPages, number: page, size, numberOfElements: content.length, first: page === 0, last: page >= totalPages - 1, empty: content.length === 0 }
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`)
  console.log(req.method, url.pathname + url.search)
  if (req.method === 'OPTIONS') return send(res, 204)

  if (req.method === 'POST' && url.pathname === '/api/backoffice/auth/login') {
    const body = await readBody(req)
    console.log('  login', body?.identifier)
    return send(res, ...login(body))
  }

  if (req.method === 'POST' && url.pathname === '/api/backoffice/auth/refresh') {
    const result = refresh(await readBody(req))
    console.log('  refresh ->', result[0])
    return send(res, ...result)
  }

  if (req.method === 'POST' && url.pathname === '/api/backoffice/auth/logout') {
    return send(res, ...logout(await readBody(req)))
  }

  // Mock-only test hook: forget every access token (refresh tokens stay valid) to exercise the 401 -> refresh -> retry path.
  if (req.method === 'POST' && url.pathname === '/__mock/expire-access-tokens') {
    accessTokens.clear()
    return send(res, 204)
  }

  if (url.pathname.startsWith('/api/agent/')) {
    const failure = authFailure(req)
    if (failure) return send(res, ...failure)
  }

  if (req.method === 'GET' && url.pathname === '/api/agent/dossiers') {
    if (url.searchParams.getAll('statut').includes('BROKEN')) return send(res, 500, { message: 'Erreur simulée' })
    return send(res, 200, listPage(url))
  }

  const detailMatch = url.pathname.match(/^\/api\/agent\/([^/]+)\/dossier$/)
  if (req.method === 'GET' && detailMatch) {
    const uuid = decodeURIComponent(detailMatch[1])
    if (uuid === 'broken') return send(res, 500, { message: 'Erreur simulée' })
    const summary = dossiers.find((dossier) => dossier.uuid !== null && dossier.uuid === uuid)
    return summary ? send(res, 200, detail(summary)) : send(res, 404, { message: 'Dossier introuvable' })
  }

  const decisionMatch = url.pathname.match(/^\/api\/agent\/dossiers\/([^/]+)\/(valider|rejeter|corriger)$/)
  if (req.method === 'POST' && decisionMatch) {
    const summary = dossiers.find((dossier) => dossier.uuid === decodeURIComponent(decisionMatch[1]))
    if (!summary) return send(res, 404, { message: 'Dossier introuvable' })
    const body = await readBody(req)
    console.log('  body', JSON.stringify(body))
    const action = decisionMatch[2]
    if (action === 'rejeter' && !body?.motif?.trim()) return send(res, 400, { message: 'Le motif est obligatoire' })
    if (action === 'corriger' && !(Array.isArray(body?.etapes) && body.etapes.length)) return send(res, 400, { message: 'Au moins une étape est requise' })
    summary.statut = action === 'valider' ? 'VALIDE' : action === 'rejeter' ? 'REJETE' : 'A_CORRIGER'
    const etapes = detail(summary).etapes
    const now = new Date().toISOString()
    if (action === 'valider') etapes.forEach((step) => Object.assign(step, { statut: 'VALIDEE', commentaire: null, dateDecision: now }))
    if (action === 'corriger') {
      for (const { etape: code, motif } of body.etapes) {
        const step = etapes.find((candidate) => candidate.etape === code)
        if (step) Object.assign(step, { statut: 'A_CORRIGER', commentaire: motif, dateDecision: now })
      }
    }
    return send(res, 204)
  }

  send(res, 404, { message: 'Not found' })
}).listen(port, '127.0.0.1', () => console.log(`Mock agent API on http://127.0.0.1:${port} (${pagedModel ? 'PagedModel' : 'classic Page'}, token TTL ${tokenTtl}s, password ${MOCK_PASSWORD})`))
