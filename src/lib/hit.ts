"use client";

/**
 * Medição de visita do portfólio — manda 1 beacon por navegação pro caixa da loja.
 *
 * Por que aqui e não no Umami: o Umami deste site só carrega depois do consentimento e a
 * ingestão dele respondeu 400 quando testada (17/10) — o portfólio ficava sem nenhum número
 * de chegada. Este beacon é sem cookie, sem IP e sem identificador: só caminho + referrer,
 * no mesmo endpoint que a loja já usa (`/api/hit`, coluna `site='portfolio'`).
 *
 * O destino é RELATIVO (`/api/hit`) e o `next.config.js` faz o rewrite pro caixa da loja.
 * Chamar skills.seu.pet direto funcionava, mas a resposta cross-origin era barrada por COEP
 * e sujava o console a cada visita; same-origin resolve sem afrouxar COEP nem CSP.
 *
 * Não coleta dado pessoal, então não depende do banner de cookies (LGPD: dado agregado), mas
 * respeita DNT/GPC: quem pediu pra não ser rastreado não é contado.
 */

import { utmsDaPagina, type Utms } from "./utm";

const URL_CAIXA =
  process.env.NEXT_PUBLIC_LOJA_HIT_URL || "/api/hit";

// utm_* viaja no corpo: o destino (caixa da loja) grava em hits.utm_source/medium/campaign
// e como property no OpenPanel. Sem isso a visita chega sem "quem mandou" (medido 24/10).
type Corpo = { site: string; path: string; ref: string } & Utms;

function pediuParaNaoSerRastreado(): boolean {
  if (typeof navigator === "undefined") return true;
  const dnt = navigator.doNotTrack;
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean })
    .globalPrivacyControl;
  return dnt === "1" || dnt === "yes" || gpc === true;
}

/** Só os hosts de produção contam. `next start` local roda com NODE_ENV=production e
 * mandava visita de localhost:3000 pro seupet (46 eventos em 3h, medido 24/10).
 * `seo.donosamuel.com.br` fica na whitelist como domínio reservado (hoje não existe —
 * confirmado 22/12/2026); não foi a causa da ausência de page_view desde 16/12 23:50:52,
 * que veio de zero visitas humanas + bloqueio deliberado de `navigator.webdriver`. */
function hostMedido(host: string): boolean {
  return (
    host === "portifolio.seu.pet" ||
    host === "www.portifolio.seu.pet" ||
    host === "seo.donosamuel.com.br" ||
    host === "www.seo.donosamuel.com.br"
  );
}

function deveMedir(): boolean {
  if (typeof window === "undefined") return false;
  // Em desenvolvimento o beacon poluiria a contagem real; só roda com override explícito.
  if (process.env.NODE_ENV !== "production" && !process.env.NEXT_PUBLIC_LOJA_HIT_URL) {
    return false;
  }
  if (!hostMedido(window.location.hostname)) return false;
  // Guard de AUTOMAÇÃO (medido 13/11/2026): o QA harness do próprio projeto
  // (`scripts/portfolio-qa-harness.mjs`, cron a cada 4h) abre o site com um UA de
  // Chrome normal. Sem esta checagem, cada rodada do QA entrava como visita humana:
  // 145 "desktop" em 7 dias, todos na `/`, hits espaçados em 16-24s e batendo
  // 00:17/04:17/08:17 — o relógio do cron, não gente.
  // `navigator.webdriver` é true no Chromium controlado por CDP/Playwright.
  if (typeof navigator !== "undefined" && navigator.webdriver === true) return false;
  return !pediuParaNaoSerRastreado();
}

/**
 * Envia o hit. Silencioso de propósito: medição nunca pode atrapalhar a página.
 *
 * `utms` sobrescreve o que vem da query string — o padrão é ler `location.search`
 * (quem chegou com `?utm_source=lifelog` mantém a atribuição) e cair em
 * `utm_source=portfolio` quando não há UTM nenhum.
 */
export function enviarHit(
  path: string,
  ref: string,
  url: string = URL_CAIXA,
  utms?: Utms,
): boolean {
  if (!deveMedir()) return false;
  const daPagina = utmsDaPagina(
    typeof window !== "undefined" ? window.location.search : "",
  );
  const corpo: Corpo = { site: "portfolio", path, ref, ...daPagina, ...utms };
  const dados = JSON.stringify(corpo);
  try {
    // text/plain evita o preflight de CORS (o servidor lê o corpo como JSON de qualquer forma).
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([dados], { type: "text/plain" }));
      return true;
    }
    void fetch(url, {
      method: "POST",
      body: dados,
      headers: { "content-type": "text/plain" },
      keepalive: true,
    }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}
