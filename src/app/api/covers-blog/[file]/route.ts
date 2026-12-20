import { NextRequest, NextResponse } from "next/server";
import { nomeCapaValido } from "@/lib/capaBlogValida";

/**
 * Capas da seção DO BLOG em mesma origem.
 *
 * Medido 13/12/2026 em produção (mobile 390x844): as 4 capas carregavam com
 * naturalWidth=0. Duas camadas de bloqueio, na ordem:
 *   1. O portfólio publica `Cross-Origin-Embedder-Policy: require-corp` e o
 *      Cloudflare da zona seu.pet reescreve `Cross-Origin-Resource-Policy:
 *      same-site` no lifelog.seu.pet -> <img> cross-site bloqueado
 *      (ERR_BLOCKED_BY_RESPONSE.NotSameOrigin) no browser.
 *   2. Rewrite de next.config para o host externo devolvia 403 `error code:
 *      1010` — o Cloudflare barra o fetch server-side do Next (Browser
 *      Integrity),-UA de biblioteca não passa.
 *
 * Cura: rota própria que busca a capa com UA de navegador e devolve mesma
 * origem (sem CORP/COEP no caminho). Path público: /covers-blog/<arquivo>
 * (rewrite interno em next.config.js aponta para cá).
 *
 * Segurança: nome validado por `nomeCapaValido` (src/lib/capaBlogValida.ts) —
 * basename com extensão allowlist; sem "/" nem ".." a URL não pode sair de
 * lifelog.seu.pet/covers/.
 */

const DESTINO = "https://lifelog.seu.pet/covers/";
const UA_NAVEGADOR =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file: raw } = await params;
  const file = decodeURIComponent(raw);
  if (!nomeCapaValido(file)) {
    return new NextResponse("arquivo invalido", { status: 400 });
  }

  try {
    const upstream = await fetch(DESTINO + file, {
      headers: {
        "User-Agent": UA_NAVEGADOR,
        Accept: "image/avif,image/webp,image/png,image/*,*/*;q=0.8",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
      },
      // Cache no edge do proprio portifolio: capa muda raro (commit no LifeLog).
      next: { revalidate: 3600 },
    });
    if (!upstream.ok || !upstream.body) {
      return new NextResponse("capa nao encontrada", { status: upstream.status });
    }
    const contentType =
      upstream.headers.get("content-type") ?? "application/octet-stream";
    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=14400, stale-while-revalidate=86400",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch {
    return new NextResponse("falha ao buscar capa", { status: 502 });
  }
}