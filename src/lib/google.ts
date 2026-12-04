import "server-only";

// Integração com o Google Agenda (Calendar). Lida com o fluxo OAuth, a
// renovação do token e a leitura dos eventos. Só roda no servidor.

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const API = "https://www.googleapis.com/calendar/v3";

const SCOPES = [
  "https://www.googleapis.com/auth/calendar.events", // criar/editar na Tona -> Google
  "https://www.googleapis.com/auth/calendar.readonly", // ler todas as agendas e as cores
  "https://www.googleapis.com/auth/userinfo.email",
];

// Lê as credenciais sem espaços/quebras de linha invisíveis que entram ao copiar.
const clientId = () => (process.env.GOOGLE_CLIENT_ID ?? "").trim();
const clientSecret = () => (process.env.GOOGLE_CLIENT_SECRET ?? "").trim();

export function googleConfigurado() {
  return !!(clientId() && clientSecret());
}

// O endereço de retorno precisa bater exatamente com o cadastrado no Google.
export function redirectUri(origem: string) {
  return `${origem}/api/google/callback`;
}

export function urlConsentimento(origem: string, state: string) {
  const p = new URLSearchParams({
    client_id: clientId(),
    redirect_uri: redirectUri(origem),
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_URL}?${p.toString()}`;
}

type Tokens = { access_token: string; refresh_token?: string; expires_in: number };

export async function trocarCodigo(code: string, origem: string): Promise<Tokens> {
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId(),
      client_secret: clientSecret(),
      redirect_uri: redirectUri(origem),
      grant_type: "authorization_code",
    }),
  });
  if (!r.ok) throw new Error(`troca de código falhou: ${r.status} ${await r.text()}`);
  return r.json();
}

export async function renovarToken(refresh_token: string): Promise<Tokens> {
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token,
      client_id: clientId(),
      client_secret: clientSecret(),
      grant_type: "refresh_token",
    }),
  });
  if (!r.ok) throw new Error(`renovação falhou: ${r.status} ${await r.text()}`);
  return r.json();
}

export async function emailDaConta(access_token: string): Promise<string | null> {
  const r = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${access_token}` } });
  if (!r.ok) return null;
  const j = (await r.json()) as { email?: string };
  return j.email ?? null;
}

export async function revogar(token: string) {
  try {
    await fetch(`${REVOKE_URL}?token=${encodeURIComponent(token)}`, { method: "POST" });
  } catch {
    // Revogar é melhor esforço; seguimos mesmo se falhar.
  }
}

export type EventoGoogle = {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  colorId?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  extendedProperties?: { private?: Record<string, string>; shared?: Record<string, string> };
};

export type AgendaGoogle = { id: string; nome: string; cor: string | null; principal: boolean };

// Lista as agendas que o usuário mantém visíveis no Google (as marcadas). Cada
// uma traz sua cor padrão. Precisa do escopo de leitura; se faltar, devolve [].
export async function listarAgendas(access_token: string): Promise<AgendaGoogle[]> {
  try {
    const r = await fetch(`${API}/users/me/calendarList?maxResults=250`, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!r.ok) return [];
    const j = (await r.json()) as {
      items?: { id: string; summary?: string; backgroundColor?: string; selected?: boolean; primary?: boolean; deleted?: boolean }[];
    };
    return (j.items ?? [])
      .filter((c) => !c.deleted && c.selected !== false)
      .map((c) => ({ id: c.id, nome: c.summary ?? c.id, cor: c.backgroundColor ?? null, principal: !!c.primary }));
  } catch {
    return [];
  }
}

// Cor padrão do calendário (hex). Eventos sem cor própria usam essa, igual ao
// Google. Pode exigir permissão extra; se falhar, devolve null (sem cor padrão).
export async function corDoCalendario(access_token: string, calendarId: string): Promise<string | null> {
  try {
    const r = await fetch(`${API}/users/me/calendarList/${encodeURIComponent(calendarId)}`, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { backgroundColor?: string };
    return j.backgroundColor ?? null;
  } catch {
    return null;
  }
}

// Paleta de cores de evento do Google por colorId. A API /colors devolve os
// tons "clássicos" (mais claros), mas a tela do Google Agenda usa os tons
// "modernos" (mais fortes). Usamos os modernos para ficar idêntico à tela.
const CORES_EVENTO_GOOGLE: Record<string, string> = {
  "1": "#7986cb", // Lavanda
  "2": "#33b679", // Sálvia
  "3": "#8e24aa", // Uva
  "4": "#e67c73", // Flamingo
  "5": "#f6bf26", // Banana
  "6": "#f4511e", // Tangerina
  "7": "#039be5", // Pavão
  "8": "#616161", // Grafite
  "9": "#3f51b5", // Mirtilo
  "10": "#0b8043", // Manjericão
  "11": "#d50000", // Tomate
};

export function coresDeEvento(): Record<string, string> {
  return CORES_EVENTO_GOOGLE;
}

// Compromisso da Tona no formato que o Google entende.
export type CompromissoTona = {
  tonaId: string;
  titulo: string;
  local?: string | null;
  notas?: string | null;
  inicio: string; // ISO
  fim?: string | null; // ISO
};

function corpoParaGoogle(c: CompromissoTona) {
  const fim = c.fim ?? new Date(new Date(c.inicio).getTime() + 60 * 60 * 1000).toISOString();
  return {
    summary: c.titulo,
    location: c.local || undefined,
    description: c.notas || undefined,
    start: { dateTime: c.inicio },
    end: { dateTime: fim },
    // Marca que o evento nasceu na Tona, para a sincronização não reimportá-lo.
    extendedProperties: { private: { tonaId: c.tonaId } },
  };
}

type EventoSalvo = { id: string; htmlLink?: string };

export async function criarEvento(access_token: string, calendarId: string, c: CompromissoTona): Promise<EventoSalvo> {
  const r = await fetch(`${API}/calendars/${encodeURIComponent(calendarId)}/events`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify(corpoParaGoogle(c)),
  });
  if (!r.ok) throw new Error(`criar evento falhou: ${r.status} ${await r.text()}`);
  return r.json();
}

// Atualiza; devolve null se o evento não existe mais lá (apagado no Google).
export async function atualizarEvento(
  access_token: string,
  calendarId: string,
  googleId: string,
  c: CompromissoTona,
): Promise<EventoSalvo | null> {
  const r = await fetch(`${API}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(googleId)}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify(corpoParaGoogle(c)),
  });
  if (r.status === 404 || r.status === 410) return null;
  if (!r.ok) throw new Error(`atualizar evento falhou: ${r.status} ${await r.text()}`);
  return r.json();
}

export async function apagarEvento(access_token: string, calendarId: string, googleId: string) {
  const r = await fetch(`${API}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(googleId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${access_token}` },
  });
  // 404/410 = já não existe lá; seguimos.
  if (!r.ok && r.status !== 404 && r.status !== 410) throw new Error(`apagar evento falhou: ${r.status} ${await r.text()}`);
}

export async function listarEventos(
  access_token: string,
  calendarId: string,
  timeMin: string,
  timeMax: string,
): Promise<EventoGoogle[]> {
  const itens: EventoGoogle[] = [];
  let pageToken: string | undefined;
  do {
    const p = new URLSearchParams({
      timeMin,
      timeMax,
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "250",
      showDeleted: "true",
    });
    if (pageToken) p.set("pageToken", pageToken);
    const r = await fetch(`${API}/calendars/${encodeURIComponent(calendarId)}/events?${p.toString()}`, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!r.ok) throw new Error(`listar eventos falhou: ${r.status} ${await r.text()}`);
    const j = (await r.json()) as { items?: EventoGoogle[]; nextPageToken?: string };
    itens.push(...(j.items ?? []));
    pageToken = j.nextPageToken;
  } while (pageToken);
  return itens;
}

// Início/fim de um evento do Google em ISO. Evento de dia inteiro usa `date`.
export function inicioFim(e: EventoGoogle): { inicio: string | null; fim: string | null } {
  const diaInteiro = (d?: { date?: string }) => (d?.date ? `${d.date}T00:00:00` : null);
  const inicio = e.start?.dateTime ?? diaInteiro(e.start);
  const fim = e.end?.dateTime ?? diaInteiro(e.end);
  return { inicio: inicio ?? null, fim: fim ?? null };
}
