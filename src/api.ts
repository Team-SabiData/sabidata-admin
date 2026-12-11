// Client API admin. Le jeton (audience 'admin') est persisté en sessionStorage
// (clé sabidata.admin.token) : survit à un refresh de page, pas à la fermeture
// de l'onglet. Tout 401 purge le token et notifie le router via onUnauthorized.
//
// VITE_API_BASE_URL : vide en prod Vercel (rewrites same-origin vers Railway).
// En local sans proxy, pointer vers http://localhost:3000.
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
const KEY = 'sabidata.admin.token';
let token: string | null = sessionStorage.getItem(KEY);
let unauthorizedCb: (() => void) | null = null;

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export const setToken = (t: string | null) => {
  token = t;
  if (t) sessionStorage.setItem(KEY, t);
  else sessionStorage.removeItem(KEY);
};
export const getToken = () => token;
export const onUnauthorized = (cb: () => void) => {
  unauthorizedCb = cb;
};

// Contrat de session : TOUT 401 purge le token puis notifie le router.
function handleUnauthorized(res: Response): void {
  if (res.status === 401) {
    setToken(null);
    unauthorizedCb?.();
  }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  handleUnauthorized(res);
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const message = (data as { error?: { message?: string } } | null)?.error?.message ?? `Erreur ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export interface AdminUser {
  id: string;
  name: string;
  role: string;
  competence: number;
  status: string;
  email: string | null;
  phone: string | null;
  balanceFcfa: number | null;
  lastLoginAt: string | null;
}
export interface Dispute {
  id: string;
  durationS: number;
  rarity: number;
  language?: string;
  dialect?: string;
  region?: string;
  audioQuality?: string;
  promptId?: string;
  promptText?: string;
  contributor?: { id: string; name: string };
  votes?: Array<{ verdict: string; validatorId: string; competence: number }>;
}
export interface QualityItem {
  id: string;
  status: string;
  durationS: number;
  audioQuality: string | null;
  silenceRatio: number | null;
  snrDb: number | null;
  language?: string;
  dialect?: string;
  promptText?: string;
  contributorId: string;
  createdAt: string;
  autocheck?: Record<string, unknown> | null;
}
export interface QualityClip {
  id: string;
  status: string;
  language: string | null;
  dialect: string | null;
  audioQuality: string | null;
  rejectionCount: number;
  deletedAt: string | null;
  audioPurged: boolean;
  contributorId: string;
  promptId: string | null;
  createdAt: string;
  votes: { correct: number; problem: number; unsure: number; total: number };
}
export interface QualityTranscription {
  id: string;
  clipId: string | null;
  archiveId: string | null;
  status: string;
  language: string | null;
  dialect: string | null;
  tier: string | null;
  matchesAudio: boolean | null;
  rejectionCount: number;
  deletedAt: string | null;
  authorId: string;
  text: string;
  votes: { correct: number; problem: number; unsure: number; total: number };
}
export interface QualityResult {
  page: number;
  limit: number;
  total: { clips: number; transcriptions: number };
  clips: QualityClip[];
  transcriptions: QualityTranscription[];
}
export interface AdminMe {
  id: string;
  name: string;
  role: string;
  competence: number;
  permissions: string[];
}
export interface RefLanguage {
  id: string;
  code: string;
  nameFr: string;
  isoBcp47: string;
  status: string;
}
export interface RefDialect {
  id: string;
  languageId: string;
  languageCode: string;
  code: string;
  nameFr: string;
  zone?: string;
  targetHours: number;
  active?: boolean;
}
export interface RefPrompt {
  id: string;
  stableId: string;
  languageCode: string;
  dialectCode?: string;
  text: string;
  writingSystem: string;
  active?: boolean;
}
export interface DatasetRelease {
  id: string;
  version: string;
  status: string;
  filterSpec: Record<string, unknown>;
  licenseTag: string;
  stats?: Record<string, unknown>;
  createdAt: string;
  publishedAt?: string;
}
export interface DatasetItem {
  id: string;
  releaseId: string;
  clipId: string;
  transcriptionId: string;
  split: 'train' | 'dev' | 'test';
  ordinal: number;
  relativePath: string;
}
export interface DatasetReleaseDetail extends DatasetRelease {
  items: DatasetItem[];
}
export interface CatalogGroup {
  key: string;
  count: number;
}
export interface CatalogResult {
  groupBy: string;
  total: number;
  groups: CatalogGroup[];
}
export interface AuditEntry {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  reason?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
export interface Wallet {
  pointsTotal: number;
  pointsPending: number;
  balanceFcfa: number;
  min: number;
  providers: string[];
}
export interface LedgerLine {
  id: string;
  delta: number;
  reason: string;
  state: string;
  refClipId?: string;
}
export interface Withdrawal {
  id: string;
  userId: string;
  amountFcfa: number;
  provider: string;
  status: string;
  createdAt: string;
}
export interface SupportConversation {
  id: string;
  userId: string;
  userName: string | null;
  clipId?: string;
  subject?: string;
  status: 'open' | 'closed';
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  lastMessageAt?: string;
  unreadForStaff: number;
}
export interface SupportMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderRole: 'user' | 'staff';
  body: string;
  createdAt: string;
}
export interface SupportConversationDetail {
  conversation: SupportConversation;
  messages: SupportMessage[];
  unreadForStaff: number;
}

export function canPerm(perms: string[] | undefined, perm: string): boolean {
  return Boolean(perms?.includes(perm));
}

export const adminApi = {
  login: (email: string, password: string) =>
    req<{ challenge: string }>('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  totp: (challenge: string, code: string) =>
    req<{ access: string }>('/admin/auth/totp', {
      method: 'POST',
      body: JSON.stringify({ challenge, code }),
    }),
  me: () => req<AdminMe>('/admin/me'),
  users: () => req<{ users: AdminUser[] }>('/admin/users'),
  disputes: () => req<{ disputes: Dispute[] }>('/admin/disputes'),
  qualityQueue: () => req<{ items: QualityItem[] }>('/admin/quality-queue'),
  quality: (filter?: { type?: 'clips' | 'transcriptions' | 'all'; status?: string; language?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams(
      Object.entries(filter ?? {}).filter(([, v]) => v != null) as [string, string][],
    ).toString();
    return req<QualityResult>(`/admin/quality${qs ? `?${qs}` : ''}`);
  },
  languages: () => req<{ languages: RefLanguage[] }>('/admin/languages'),
  createLanguage: (input: { code: string; nameFr: string; isoBcp47: string }) =>
    req<{ language: RefLanguage }>('/admin/languages', { method: 'POST', body: JSON.stringify(input) }),
  updateLanguage: (code: string, patch: { nameFr?: string; isoBcp47?: string; active?: boolean }) =>
    req<{ language: RefLanguage }>(`/admin/languages/${encodeURIComponent(code)}`, {
      method: 'PATCH', body: JSON.stringify(patch),
    }),
  deleteLanguage: (code: string) =>
    req<{ ok: boolean; code: string; active: boolean }>(`/admin/languages/${encodeURIComponent(code)}`, {
      method: 'DELETE',
    }),
  dialects: (lang?: string) =>
    req<{ dialects: RefDialect[] }>(`/admin/dialects${lang ? `?lang=${encodeURIComponent(lang)}` : ''}`),
  createDialect: (input: {
    languageCode: string; code: string; nameFr: string; zone?: string; targetHours?: number;
  }) => req<{ dialect: RefDialect }>('/admin/dialects', { method: 'POST', body: JSON.stringify(input) }),
  updateDialect: (id: string, patch: { nameFr?: string; zone?: string | null; targetHours?: number; active?: boolean }) =>
    req<{ dialect: RefDialect }>(`/admin/dialects/${id}`, {
      method: 'PATCH', body: JSON.stringify(patch),
    }),
  deleteDialect: (id: string) =>
    req<{ ok: boolean; id: string; active: boolean }>(`/admin/dialects/${id}`, {
      method: 'DELETE',
    }),
  prompts: (lang?: string) =>
    req<{ prompts: RefPrompt[] }>(`/admin/prompts${lang ? `?lang=${encodeURIComponent(lang)}` : ''}`),
  createPrompt: (input: { stableId: string; languageCode: string; dialectCode?: string; text: string }) =>
    req<{ prompt: RefPrompt }>('/admin/prompts', { method: 'POST', body: JSON.stringify(input) }),
  setPromptActive: (stableId: string, active: boolean) =>
    req<{ ok: boolean; stableId: string; active: boolean; prompt: RefPrompt }>(`/admin/prompts/${encodeURIComponent(stableId)}`, {
      method: 'PATCH', body: JSON.stringify({ active }),
    }),
  updatePrompt: (stableId: string, patch: { text?: string; active?: boolean }) =>
    req<{ ok: boolean; stableId: string; active: boolean; prompt: RefPrompt }>(`/admin/prompts/${encodeURIComponent(stableId)}`, {
      method: 'PATCH', body: JSON.stringify(patch),
    }),
  deletePrompt: (stableId: string) =>
    req<{ ok: boolean; stableId: string; active: boolean }>(`/admin/prompts/${encodeURIComponent(stableId)}`, {
      method: 'DELETE',
    }),
  listDatasetReleases: () => req<{ releases: DatasetRelease[] }>('/admin/dataset/releases'),
  createDatasetRelease: (input: {
    version: string;
    licenseTag?: string;
    filter?: { languages?: string[]; aOnly?: boolean; commercialOnly?: boolean };
  }) =>
    req<{ release: DatasetRelease; itemCount: number; preview: string[] }>('/admin/dataset/releases', {
      method: 'POST', body: JSON.stringify(input),
    }),
  downloadManifest: async (id: string): Promise<string> => {
    const res = await fetch(apiUrl(`/admin/dataset/releases/${id}/manifest`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    handleUnauthorized(res);
    if (!res.ok) throw new Error(`Manifeste indisponible (${res.status})`);
    return res.text();
  },
  getDatasetRelease: (id: string) =>
    req<DatasetReleaseDetail>(`/admin/dataset/releases/${id}`),
  catalog: (groupBy: 'language' | 'dialect' | 'quality' | 'tier', filter?: {
    language?: string; dialect?: string; quality?: 'A' | 'B' | 'C'; tier?: 'gold' | 'silver' | 'bronze';
  }) => {
    const qs = new URLSearchParams({ groupBy, ...Object.fromEntries(
      Object.entries(filter ?? {}).filter(([, v]) => v) as [string, string][],
    ) }).toString();
    return req<CatalogResult>(`/admin/dataset/catalog?${qs}`);
  },
  downloadCatalog: async (format: 'zip' | 'jsonl', filter?: {
    language?: string; dialect?: string; quality?: 'A' | 'B' | 'C'; tier?: 'gold' | 'silver' | 'bronze';
  }): Promise<Blob> => {
    const qs = new URLSearchParams({ format, ...Object.fromEntries(
      Object.entries(filter ?? {}).filter(([, v]) => v) as [string, string][],
    ) }).toString();
    const res = await fetch(apiUrl(`/admin/dataset/catalog/download?${qs}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    handleUnauthorized(res);
    if (!res.ok) throw new Error(`Téléchargement indisponible (${res.status})`);
    return res.blob();
  },
  updateUser: (id: string, patch: { role?: string; competence?: number }, reason: string) =>
    req<{ id: string; role: string; competence: number }>(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ ...patch, reason }),
    }),
  createUser: (input: { name: string; email?: string; phone?: string; role: string; password?: string }) =>
    req<{ id: string; name: string; role: string }>('/admin/users', { method: 'POST', body: JSON.stringify(input) }),
  deleteUser: (id: string, reason: string) =>
    req<{ id: string; status: string }>(`/admin/users/${id}`, { method: 'DELETE', body: JSON.stringify({ reason }) }),
  resetPassword: (id: string, password: string, reason: string) =>
    req<{ id: string; passwordReset: boolean; sessionsRevoked: boolean }>(`/admin/users/${id}/password`, {
      method: 'POST',
      body: JSON.stringify({ password, reason }),
    }),
  setUserStatus: (id: string, status: 'active' | 'suspended' | 'banned', reason: string) =>
    req<{ id: string; status: string }>(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify({ status, reason }) }),
  userWallet: (id: string) => req<Wallet>(`/admin/users/${id}/wallet`),
  userLedger: (id: string) => req<{ entries: LedgerLine[] }>(`/admin/users/${id}/ledger`),
  userActivity: (id: string) => req<{ entries: AuditEntry[] }>(`/admin/users/${id}/activity`),
  adjust: (id: string, delta: number, reason: string) =>
    req<{ pointsTotal: number }>(`/admin/users/${id}/adjustments`, { method: 'POST', body: JSON.stringify({ delta, reason }) }),
  withdrawals: (status?: string) =>
    req<{ withdrawals: Withdrawal[] }>(`/admin/withdrawals${status ? `?status=${status}` : ''}`),
  decideWithdrawal: (id: string, decision: 'approved' | 'rejected', reason: string) =>
    req<{ status: string }>(`/admin/withdrawals/${id}/decide`, { method: 'POST', body: JSON.stringify({ decision, reason }) }),
  arbitrate: (id: string, result: 'validated' | 'rejected', reason: string) =>
    req<{ status: string; reason: string }>(`/admin/clips/${id}/arbitrate`, {
      method: 'POST',
      body: JSON.stringify({ result, reason }),
    }),
  // Audience 'mobile' requise par /api/clips/:id/audio → route admin dédiée
  // (garde content.read_any) qui rejoue le même flux audio pour les litiges.
  fetchClipAudio: async (id: string): Promise<string> => {
    const res = await fetch(apiUrl(`/admin/clips/${id}/audio`), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    handleUnauthorized(res);
    if (!res.ok) throw new Error(`Audio indisponible (${res.status})`);
    return URL.createObjectURL(await res.blob());
  },
  auditLog: (filter?: { actor?: string; entity?: string; action?: string }) => {
    const qs = new URLSearchParams(
      Object.entries(filter ?? {}).filter(([, v]) => v) as [string, string][],
    ).toString();
    return req<{ entries: AuditEntry[] }>(`/admin/audit-log${qs ? `?${qs}` : ''}`);
  },
  // — Support staff —
  supportConversations: (filter?: { status?: 'open' | 'closed'; page?: number; limit?: number }) => {
    const qs = new URLSearchParams(
      Object.entries(filter ?? {}).filter(([, v]) => v != null) as [string, string][],
    ).toString();
    return req<{ conversations: SupportConversation[]; page: number; limit: number }>(
      `/admin/support/conversations${qs ? `?${qs}` : ''}`,
    );
  },
  supportConversation: (id: string) =>
    req<SupportConversationDetail>(`/admin/support/conversations/${id}`),
  supportSendMessage: (id: string, body: string) =>
    req<{ message: SupportMessage }>(`/admin/support/conversations/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),
  supportMarkRead: (id: string) =>
    req<{ conversation: SupportConversation; unreadForStaff: number }>(
      `/admin/support/conversations/${id}/read`,
      { method: 'POST' },
    ),
  supportClose: (id: string) =>
    req<{ conversation: SupportConversation }>(`/admin/support/conversations/${id}/close`, {
      method: 'POST',
    }),
};
