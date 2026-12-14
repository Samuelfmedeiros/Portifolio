// ═══════════════════════════════════════════════════════════════
// lifelogRss — busca os últimos posts do LifeLog via RSS
// Server-side apenas (fetch com revalidate ISR).
// Segurança: URL fixa (sem SSRF), timeout, fallback silencioso,
// parser restrito (sem XXE), links http(s) validados, accent #hex.
// ═══════════════════════════════════════════════════════════════

// 🔴 14/09/2026: o LifeLog passou a ter feeds SEPARADOS por idioma
// (/rss.xml = PT-only, /en/rss.xml = EN). Ler só o PT fazia a secao DO BLOG
// sumir em modo EN (476px a menos, 0 posts) — bug que derrubou os baselines
// visuais do CI e escondeu a secao de todo visitante em ingles.
const LIFELOG_RSS_URLS = {
  pt: "https://lifelog.seu.pet/rss.xml",
  en: "https://lifelog.seu.pet/en/rss.xml",
} as const;
export type LifelogLang = keyof typeof LIFELOG_RSS_URLS;
const FETCH_TIMEOUT_MS = 5000;
export const LIFELOG_CACHE_TTL = 1800; // 30min ISR — alinhado com revalidate da página (Samuel 09/08/2026)
export const MAX_POSTS = 12; // por feed; com PT+EN = ate 24 na fila antes do filtro por locale

export interface LifelogPost {
  title: string;
  url: string;
  date?: string; // ISO string do pubDate
  excerpt?: string;
  cover?: string; // capa (enclosure)
  project?: string; // id do projeto (ex: capivara)
  accent?: string; // cor do projeto (ex: #f59e0b)
}

/** Valida se é uma cor hex (#rgb/#rrggbb) — nunca url()/javascript:. */
function isValidHex(color: string): boolean {
  return /^#[0-9a-fA-F]{3,8}$/.test(color);
}

/**
 * Entidades HTML NOMEADAS consideradas seguras. Tudo que não está aqui
 * (&xxe;, &custom;, &entidade-do-autor;) é referência não resolvida e
 * derruba o item — é o que preserva a proteção contra XXE sem punir o
 * texto legítimo do autor.
 */
const ENTIDADES_SEGURAS: Record<string, string> = {
  quot: '"',
  amp: "&",
  lt: "<",
  gt: ">",
  apos: "'",
  nbsp: "\u00A0",
};

/**
 * Decodifica entidades HTML seguras (nomeadas da lista + numéricas #39/#x27).
 * Retorna null quando sobra referência desconhecida — o chamador descarta o item.
 *
 * 🔴 03/12/2026 — real, medido em produção: o parser DESCARTAVA qualquer título
 * com entidade (`if (/&[a-zA-Z0-9#]+;/.test(title)) continue;`), e o LifeLog
 * escapa aspas como entidade. Resultado: "Meu agente disse 'pronto'. Ele estava
 * mentindo." (02/12 14:40 GMT) e "7 verificações antes de confiar no 'feito'"
 * (02/12 00:40 GMT) NUNCA apareceram na seção DO BLOG — 3 commits de "rebuild
 * automatico" no master não curaram nada, porque o defeito era do parse, não do
 * deploy. Proteção XXE continua inteira: entidade fora da lista = item fora.
 */
function decodificarEntidades(texto: string): string | null {
  let desconhecida = false;
  const saida = texto.replace(
    /&(#[0-9]+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g,
    (match, ref: string) => {
      if (ref.startsWith("#")) {
        const hex = ref[1] === "x" || ref[1] === "X";
        const code = parseInt(hex ? ref.slice(2) : ref.slice(1), hex ? 16 : 10);
        if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
          return String.fromCodePoint(code);
        }
        desconhecida = true;
        return match;
      }
      const valor = ENTIDADES_SEGURAS[ref.toLowerCase()];
      if (valor === undefined) {
        desconhecida = true;
        return match;
      }
      return valor;
    },
  );
  return desconhecida ? null : saida;
}

/**
 * Capa do LifeLog em MESMA ORIGEM. Medido 13/12/2026 em produção (mobile
 * 390x844): as 4 capas da seção DO BLOG carregavam com naturalWidth=0
 * (ícone de imagem quebrada). Causa: o portfólio publica
 * `Cross-Origin-Embedder-Policy: require-corp` e o Cloudflare da zona
 * seu.pet reescreve `Cross-Origin-Resource-Policy: same-site` no
 * lifelog.seu.pet (host direto no Vercel manda same-origin/cross-origin —
 * a regra da zona passa por cima). <img> cross-site com CORP same-site sob
 * COEP require-corp = ERR_BLOCKED_BY_RESPONSE.NotSameOrigin.
 * Cura: path relativo (/covers-blog/<arquivo>) com rewrite same-origin em
 * next.config.js — mesma origem não depende de CORP.
 */
function capaSameOrigin(url: string): string | undefined {
  try {
    const u = new URL(url);
    const hostsLifeLog = ["lifelog.seu.pet", "lifelog-sepia.vercel.app"];
    if (!hostsLifeLog.includes(u.hostname)) return url;
    const arquivo = u.pathname.replace(/^\/covers\//, "");
    if (!arquivo) return url;
    return `/covers-blog/${arquivo}`;
  } catch {
    return url;
  }
}

/** Extrai os primeiros N itens do RSS sem resolver entidades externas. */
export function parseRssItems(xml: string, max: number = MAX_POSTS): LifelogPost[] {
  if (!xml || typeof xml !== "string") return [];
  // Remove DOCTYPE (proteção contra XXE) antes de qualquer parsing
  const safeXml = xml.replace(/<!DOCTYPE[^>]*>/gi, "");
  const itemMatches = Array.from(safeXml.matchAll(/<item>([\s\S]*?)<\/item>/gi));
  if (itemMatches.length === 0) return [];

  const posts: LifelogPost[] = [];
  for (const m of itemMatches) {
    const item = m[1];

    const titleMatch = item.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
    const linkMatch = item.match(/<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i);
    const dateMatch = item.match(/<pubDate>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/pubDate>/i);
    const descMatch = item.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i);
    const enclosureMatch = item.match(/<enclosure[^>]*url="([^"]+)"[^>]*\/?>/i);
    const projectMatch = item.match(/<project>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/project>/i);
    const accentMatch = item.match(/<accent>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/accent>/i);

    const rawTitle = titleMatch ? titleMatch[1].trim() : "";
    const rawExcerpt = descMatch ? descMatch[1].trim() : "";
    const url = linkMatch ? linkMatch[1].trim() : "";
    if (!rawTitle || !url) continue;
    // Só aceita http(s) — nunca javascript: nem dados arbitrários
    if (!/^https?:\/\//i.test(url)) continue;

    // Decodifica o texto do autor; entidade desconhecida (&xxe;) derruba o item.
    const title = decodificarEntidades(rawTitle);
    const excerptDecod = rawExcerpt ? decodificarEntidades(rawExcerpt) : "";
    if (title === null || excerptDecod === null) continue;

    // Mantém PT E EN no array — o BlogSection filtra por locale
    // (PT mostra sem /en/, EN mostra com /en/). Antes filtrávamos EN aqui
    // e o modo EN do site ficava sem a seção DO BLOG (bug 15/08/2026).

    const cover = enclosureMatch?.[1]?.trim();
    const accent = accentMatch ? accentMatch[1].trim() : undefined;

    posts.push({
      title,
      url,
      date: dateMatch ? dateMatch[1].trim() : undefined,
      excerpt: excerptDecod ? excerptDecod.slice(0, 220) : undefined,
      cover: cover && /^https?:\/\//i.test(cover) ? capaSameOrigin(cover) : undefined,
      project: projectMatch ? projectMatch[1].trim() : undefined,
      accent: accent && isValidHex(accent) ? accent : undefined,
    });

    if (posts.length >= max) break;
  }

  // Ordena por data de publicação desc — posts PT/EN com a mesma pubDate
  // (ex: grade cíclica 2 posts/dia) têm ordem instável no RSS; o portfólio
  // deve mostrar os 3 MAIS RECENTES, não os primeiros do XML (bug 09/08/2026).
  posts.sort((a, b) => {
    const da = Date.parse(a.date || "");
    const db = Date.parse(b.date || "");
    if (!Number.isNaN(da) && !Number.isNaN(db) && da !== db) return db - da;
    // Empate na data: título como tiebreaker determinístico
    return a.title.localeCompare(b.title);
  });

  return posts;
}

/** Busca UM feed (PT ou EN). Em qualquer falha retorna [] (nao derruba o outro). */
async function fetchFeed(lang: LifelogLang): Promise<LifelogPost[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    const res = await fetch(LIFELOG_RSS_URLS[lang], {
      next: { revalidate: LIFELOG_CACHE_TTL },
      signal: controller.signal,
      headers: { Accept: "application/rss+xml, application/xml, text/xml" },
      // Sem force-cache: com revalidate ISR, o Next decide quando revalidar.
      // force-cache aqui fazia o fetch reutilizar o cache antigo do build (bug 09/08).
    });

    clearTimeout(timer);

    if (!res.ok) {
      console.warn(`[lifelogRss] ${lang} HTTP ${res.status} — fallback`);
      return [];
    }
    const xml = await res.text();
    return parseRssItems(xml);
  } catch (err) {
    console.warn(
      `[lifelogRss] ${lang} fetch failed — fallback: ${err instanceof Error ? err.message : String(err)}`,
    );
    return [];
  }
}

/**
 * Busca os últimos posts do blog nos DOIS feeds (PT + EN) em paralelo.
 * Dedupe por URL (protege se o LifeLog voltar a misturar os idiomas) e
 * ordena por data desc com tiebreak determinístico em título.
 * Os links EN já vêm com "/en/" — é assim que o BlogSection filtra por locale.
 */
export async function getLatestLifelogPosts(): Promise<LifelogPost[]> {
  const [pt, en] = await Promise.all([fetchFeed("pt"), fetchFeed("en")]);
  if (pt.length === 0 && en.length === 0) return [];

  const seen = new Set<string>();
  const merged: LifelogPost[] = [];
  for (const p of [...pt, ...en]) {
    if (seen.has(p.url)) continue;
    seen.add(p.url);
    merged.push(p);
  }

  merged.sort((a, b) => {
    const da = Date.parse(a.date || "");
    const db = Date.parse(b.date || "");
    if (!Number.isNaN(da) && !Number.isNaN(db) && da !== db) return db - da;
    return a.title.localeCompare(b.title);
  });

  return merged.slice(0, MAX_POSTS * 2);
}