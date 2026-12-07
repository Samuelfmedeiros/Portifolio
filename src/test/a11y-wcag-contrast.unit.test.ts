// @ts-nocheck — lê globals.css via fs (node); o tsconfig do app não tem types:["node"].
// Teste de contraste WCAG 2.x (real, determinístico, sem servidor) que cobre o gap
// da rodada 4: e2e `a11y-contrast-region` flaka sob carga da suíte completa
// (workers paralelos + CPU saturada) e passa isolado. Este teste trava as MESMAS
// correções de fonte (12/09/2026) de forma determinística:
//   - WhatsApp CTA: --whatsapp-contrast sobre --whatsapp  >= 4.5:1 (serious, todos os temas)
//   - Link repo dos games: --alt-readable sobre --bg-primary >= 4.5:1 (serious, dark)
// Controles negativos provam que o teste detecta regressão (text-white cru e
// --accent-alt cru reprovavam AA no axe em produção).
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

function read(rel: string): string {
  const abs = join(process.cwd(), rel);
  if (!existsSync(abs)) throw new Error(`arquivo ausente: ${rel}`);
  return readFileSync(abs, "utf8");
}

/** Extrai o bloco de um tema (.theme-dark { ... } ou .theme-light { ... }). */
function blocoTema(css: string, tema: string): string {
  const m = css.match(new RegExp(`\\.theme-${tema}\\s*\\{([^}]*)\\}`));
  if (!m) throw new Error(`bloco .theme-${tema} nao encontrado em globals.css`);
  return m[1];
}

/** Extraco de variaveis CSS --nome: valor; de um bloco de tema. */
function variaveis(bloco: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of bloco.matchAll(/--([a-zA-Z0-9-]+)\s*:\s*([^;]+?)\s*;/g)) {
    out[m[1]] = m[2].trim();
  }
  return out;
}

/**
 * Resolve `var(--x)` recursivamente contra o mapa de variaveis do tema.
 * Devolve o valor bruto (ex: "#25d366" ou "color-mix(in srgb, ...)").
 */
function resolverVar(valor: string, vars: Record<string, string>): string {
  let resultado = valor;
  let passou = 0;
  while (passou++ < 8 && /var\(--([a-zA-Z0-9-]+)\)/.test(resultado)) {
    resultado = resultado.replace(/var\(--([a-zA-Z0-9-]+)\)/g, (_m, nome) => {
      return vars[nome] ?? "";
    });
  }
  return resultado;
}

/**
 * Resolve `color-mix(in srgb, corA p%, corB)` para uma cor hex #RRGGBB.
 * corA/corB podem ser hex (#RRGGBB) ou #RRGGBBAA (ignora alpha).
 * Mistura linear de canais sRGB 0-255.
 */
function resolverColorMix(expr: string): string {
  const m = expr.match(/color-mix\(in srgb,\s*([^,\s]+)(?:\s+(\d+)%)\s*,\s*([^)]+)\)/);
  if (!m) throw new Error(`color-mix nao resolvível: ${expr}`);
  const hexA = corParaHex(m[1]);
  const p = parseInt(m[2], 10) / 100;
  const hexB = corParaHex(m[3]);
  const mistura = (c: number) => Math.round(c * 255);
  const r = mistura(p * hexA[0] + (1 - p) * hexB[0]);
  const g = mistura(p * hexA[1] + (1 - p) * hexB[1]);
  const b = mistura(p * hexA[2] + (1 - p) * hexB[2]);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

/** Converte uma cor (hex #RRGGBB, hex curto, ou nome CSS basico) para [r,g,b] 0-1. */
function corParaHex(cor: string): [number, number, number] {
  const c = cor.trim();
  if (c.startsWith("#")) {
    const h = c.slice(1);
    if (h.length === 3) {
      return [parseInt(h[0] + h[0], 16) / 255, parseInt(h[1] + h[1], 16) / 255, parseInt(h[2] + h[2], 16) / 255];
    }
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }
  // fallback para nomes usados nos controles negativos
  const nomes: Record<string, [number, number, number]> = {
    white: [1, 1, 1],
  };
  if (nomes[c]) return nomes[c];
  throw new Error(`cor nao suportada: ${cor}`);
}

/** Resolve um valor de cor do tema para hex #RRGGBB (suporta var() e color-mix). */
function resolverCor(valor: string, vars: Record<string, string>): string {
  const v = resolverVar(valor, vars);
  if (v.startsWith("color-mix(")) {
    return resolverColorMix(v);
  }
  return v;
}

/** Luminância relativa WCAG 2.x de uma cor hex #RRGGBB. */
function luminanciaRelativa(hex: string): number {
  const h = hex.replace(/^#/, "");
  const [r, g, b] = [h.slice(0, 2), h.slice(2, 4), h.slice(4, 6)].map((c) => {
    const x = parseInt(c, 16) / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Ratio de contraste WCAG (maior/menor). >= 4.5:1 = AA texto normal. */
function contraste(fg: string, bg: string): number {
  const l1 = luminanciaRelativa(fg);
  const l2 = luminanciaRelativa(bg);
  const claro = Math.max(l1, l2);
  const escuro = Math.min(l1, l2);
  return (claro + 0.05) / (escuro + 0.05);
}

const CSS = read("src/app/globals.css");

for (const tema of ["dark", "light"] as const) {
  const vars = variaveis(blocoTema(CSS, tema));

  describe(`contraste WCAG — tema ${tema}`, () => {
    it("defini os tokens de contraste exigidos pelo gap 12/09/2026", () => {
      expect(vars.whatsapp).toBeDefined();
      expect(vars["whatsapp-contrast"]).toBeDefined();
      expect(vars["bg-primary"]).toBeDefined();
      expect(vars["accent-alt"]).toBeDefined();
      expect(vars["alt-readable"]).toBeDefined();
      expect(vars["accent-readable"]).toBeDefined();
    });

    it("WhatsApp CTA: --whatsapp-contrast sobre --whatsapp >= 4.5:1 (AA)", () => {
      const fg = resolverCor(vars["whatsapp-contrast"], vars);
      const bg = resolverCor(vars.whatsapp, vars);
      const ratio = contraste(fg, bg);
      console.log(`[wcag ${tema}] WhatsApp CTA ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1`);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });

    it("Link repo dos games: --alt-readable sobre --bg-primary >= 4.5:1 (AA)", () => {
      const fg = resolverCor(vars["alt-readable"], vars);
      const bg = resolverCor(vars["bg-primary"], vars);
      const ratio = contraste(fg, bg);
      console.log(`[wcag ${tema}] Link repo ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1`);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });

    it("Skill category badge: --accent-readable sobre --bg-primary >= 4.5:1 (AA)", () => {
      const fg = resolverCor(vars["accent-readable"], vars);
      const bg = resolverCor(vars["bg-primary"], vars);
      const ratio = contraste(fg, bg);
      console.log(`[wcag ${tema}] Skill badge ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1`);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  });
}

describe("controles negativos — regressao seria detectada", () => {
  const darkVars = variaveis(blocoTema(CSS, "dark"));

  it("texto branco puro sobre --whatsapp (dark) reprova AA: era 1.98:1 no axe", () => {
    const fg = "#ffffff";
    const bg = resolverCor(darkVars.whatsapp, darkVars);
    const ratio = contraste(fg, bg);
    console.log(`[wcag neg] text-white sobre ${bg} (dark) = ${ratio.toFixed(2)}:1`);
    expect(ratio).toBeLessThan(4.5);
  });

  it("--accent-alt cru sobre --bg-primary (dark) reprova AA: era 4.41:1 no axe", () => {
    const fg = resolverCor(darkVars["accent-alt"], darkVars);
    const bg = resolverCor(darkVars["bg-primary"], darkVars);
    const ratio = contraste(fg, bg);
    console.log(`[wcag neg] --accent-alt ${fg} sobre ${bg} (dark) = ${ratio.toFixed(2)}:1`);
    expect(ratio).toBeLessThan(4.5);
  });
});
