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

/** Extrai o bloco de um tema (.theme-dark { ... } ou .theme-light { ... }) lidando com chaves aninhadas. */
function blocoTema(css: string, tema: string): string {
  const inicio = css.indexOf(`.theme-${tema} {`);
  if (inicio === -1) throw new Error(`bloco .theme-${tema} nao encontrado em globals.css`);
  let profundidade = 0;
  let fim = inicio;
  for (let i = inicio; i < css.length; i++) {
    if (css[i] === '{') profundidade++;
    else if (css[i] === '}') {
      profundidade--;
      if (profundidade === 0) {
        fim = i;
        break;
      }
    }
  }
  return css.slice(inicio, fim + 1);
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

/** Converte uma cor (hex #RRGGBB, hex curto, rgb/rgba, ou nome CSS basico) para [r,g,b] 0-1. */
function corParaHex(cor: string): [number, number, number] {
  const c = cor.trim();
  if (c.startsWith("#")) {
    const h = c.slice(1);
    if (h.length === 3) {
      return [parseInt(h[0] + h[0], 16) / 255, parseInt(h[1] + h[1], 16) / 255, parseInt(h[2] + h[2], 16) / 255];
    }
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }
  // rgb() ou rgba()
  const rgbMatch = c.match(/rgba?\(([^)]+)\)/);
  if (rgbMatch) {
    const partes = rgbMatch[1].split(/[\s,]+/).map((x) => parseFloat(x.trim()));
    return [partes[0] / 255, partes[1] / 255, partes[2] / 255];
  }
  // fallback para nomes usados nos controles negativos
  const nomes: Record<string, [number, number, number]> = {
    white: [1, 1, 1],
  };
  if (nomes[c]) return nomes[c];
  throw new Error(`cor nao suportada: ${cor}`);
}

/** Resolve um valor de cor do tema para hex #RRGGBB (suporta var() e color-mix).
 * Se o resultado for rgba(), compõe sobre --bg-primary do tema para obter cor sólida. */
function resolverCor(valor: string, vars: Record<string, string>): string {
  const v = resolverVar(valor, vars);
  if (v.startsWith("color-mix(")) {
    return resolverColorMix(v);
  }
  // Se for rgba(), compor sobre --bg-primary
  if (v.startsWith("rgba(")) {
    const partes = v.match(/rgba?\(([^)]+)\)/)?.[1].split(/[\s,]+/).map((x) => parseFloat(x.trim()));
    if (partes && partes.length === 4) {
      const [r, g, b, a] = partes;
      const bg = resolverCor(vars["bg-primary"], vars); // bg-primary é sempre hex
      const bgRgb = corParaHex(bg);
      const cr = Math.round((r / 255 * a + bgRgb[0] * (1 - a)) * 255);
      const cg = Math.round((g / 255 * a + bgRgb[1] * (1 - a)) * 255);
      const cb = Math.round((b / 255 * a + bgRgb[2] * (1 - a)) * 255);
      return `#${cr.toString(16).padStart(2, "0")}${cg.toString(16).padStart(2, "0")}${cb.toString(16).padStart(2, "0")}`;
    }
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
      // asserts de verdade: o token existe E é uma cor CSS real (hex/var/mix),
      // não apenas definido (MARCO 13: toBeDefined não conta como asserção).
      const COR = /^(#|var\(|oklch|rgba?\(|hsla?\(|color-mix\()/;
      expect(vars.whatsapp).toMatch(COR);
      expect(vars["whatsapp-contrast"]).toMatch(COR);
      expect(vars["bg-primary"]).toMatch(COR);
      expect(vars["accent-alt"]).toMatch(COR);
      expect(vars["alt-readable"]).toMatch(COR);
      expect(vars["accent-readable"]).toMatch(COR);
      expect(vars["glass-bg"]).toMatch(COR);
      expect(vars["text-primary"]).toMatch(COR);
      expect(vars["proficiency-expert"]).toMatch(COR);
      expect(vars["proficiency-advanced"]).toMatch(COR);
      expect(vars["proficiency-proficient"]).toMatch(COR);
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

    it("NÍVEL label: --text-primary sobre --glass-bg >= 4.5:1 (AA)", () => {
      const fg = resolverCor(vars["text-primary"], vars);
      const bg = resolverCor(vars["glass-bg"], vars);
      const ratio = contraste(fg, bg);
      console.log(`[wcag ${tema}] NÍVEL label ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1`);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });

    it("Proficiency Expert: --proficiency-expert sobre --glass-bg >= 4.5:1 (AA)", () => {
      const fg = resolverCor(vars["proficiency-expert"], vars);
      const bg = resolverCor(vars["glass-bg"], vars);
      const ratio = contraste(fg, bg);
      console.log(`[wcag ${tema}] Proficiency Expert ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1`);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });

    it("Proficiency Advanced: --proficiency-advanced sobre --glass-bg >= 4.5:1 (AA)", () => {
      const fg = resolverCor(vars["proficiency-advanced"], vars);
      const bg = resolverCor(vars["glass-bg"], vars);
      const ratio = contraste(fg, bg);
      console.log(`[wcag ${tema}] Proficiency Advanced ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1`);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });

    it("Proficiency Proficient: --proficiency-proficient sobre --glass-bg >= 4.5:1 (AA)", () => {
      const fg = resolverCor(vars["proficiency-proficient"], vars);
      const bg = resolverCor(vars["glass-bg"], vars);
      const ratio = contraste(fg, bg);
      console.log(`[wcag ${tema}] Proficiency Proficient ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1`);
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

  it("proficiency colors light (valores antigos claros) sobre glass-bg light REPROVAM AA (era o bug)", () => {
    // O bug era no glass-bg (semi-transparente), não no bg-primary sólido
    // Apenas expert e proficient falhavam; advanced (#2563eb) passa mesmo no glass-bg
    const lightVars = variaveis(blocoTema(CSS, "light"));
    const bg = resolverCor(lightVars["glass-bg"], lightVars); // glass-bg composto sobre bg-primary
    const antigos = {
      expert: "#16a34a",
      proficient: "#d97706",
    };
    for (const [nome, cor] of Object.entries(antigos)) {
      const ratio = contraste(cor, bg);
      console.log(`[wcag neg] proficiency-${nome} antigo ${cor} sobre ${bg} (light glass-bg) = ${ratio.toFixed(2)}:1`);
      expect(ratio).toBeLessThan(4.5);
    }
  });
});

describe("Data tag (Tailwind emerald) — contraste no badge de tech", () => {
  // Cores Tailwind fixas (não são variáveis CSS)
  const emerald500_15 = "rgba(16, 185, 129, 0.15)"; // bg-emerald-500/15
  const emerald400 = "#34d399"; // text-emerald-400 (dark)
  const emerald700 = "#047857"; // text-emerald-700 (light, via .theme-light override)

  /** Compõe badge bg (emerald-500/15) sobre glass-bg, depois sobre bg-primary. */
  function comporBadgeBg(vars: Record<string, string>): string {
    const glassBg = resolverCor(vars["glass-bg"], vars); // glass-bg já composto sobre bg-primary
    // Agora compõe emerald-500/15 sobre o glass-bg resolvido
    const partes = emerald500_15.match(/rgba?\(([^)]+)\)/)?.[1].split(/[\s,]+/).map((x) => parseFloat(x.trim()));
    if (!partes || partes.length !== 4) throw new Error("emerald500_15 parse failed");
    const [r, g, b, a] = partes;
    const glassRgb = corParaHex(glassBg);
    const cr = Math.round((r / 255 * a + glassRgb[0] * (1 - a)) * 255);
    const cg = Math.round((g / 255 * a + glassRgb[1] * (1 - a)) * 255);
    const cb = Math.round((b / 255 * a + glassRgb[2] * (1 - a)) * 255);
    return `#${cr.toString(16).padStart(2, "0")}${cg.toString(16).padStart(2, "0")}${cb.toString(16).padStart(2, "0")}`;
  }

  it("Data tag dark: emerald-400 sobre badge-bg (emerald-500/15 sobre glass-bg) >= 4.5:1", () => {
    const darkVars = variaveis(blocoTema(CSS, "dark"));
    const bg = comporBadgeBg(darkVars);
    const ratio = contraste(emerald400, bg);
    console.log(`[wcag data-tag dark] ${emerald400} sobre ${bg} = ${ratio.toFixed(2)}:1`);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("Data tag light: emerald-700 (override) sobre badge-bg (emerald-500/15 sobre glass-bg) >= 4.5:1", () => {
    const lightVars = variaveis(blocoTema(CSS, "light"));
    const bg = comporBadgeBg(lightVars);
    const ratio = contraste(emerald700, bg);
    console.log(`[wcag data-tag light] ${emerald700} sobre ${bg} = ${ratio.toFixed(2)}:1`);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("controle negativo: emerald-400 cru sobre badge-bg no light REPROVA (era o bug)", () => {
    const lightVars = variaveis(blocoTema(CSS, "light"));
    const bg = comporBadgeBg(lightVars);
    const ratio = contraste(emerald400, bg);
    console.log(`[wcag neg data-tag] emerald-400 cru ${emerald400} sobre ${bg} (light) = ${ratio.toFixed(2)}:1`);
    expect(ratio).toBeLessThan(4.5);
  });
});
