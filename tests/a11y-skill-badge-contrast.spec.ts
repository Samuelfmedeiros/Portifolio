import { test, expect } from '@playwright/test';

/**
 * Contraste REAL das etiquetas de categoria dos cards de skill ("BI", "Data",
 * "Backend", "AI", "Web", "DevOps", "Tools") — gap da rodada UI (mobile).
 *
 * O achado: a etiqueta pequena (fonte 9px) usa `text-[var(--accent)]/70`
 * dentro de um selo de fundo claro (`bg-[var(--accent)]/8`). No tema light o
 * accent #0369a1 a 70% de alpha sobre o selo claro compõe ~2.9:1 — reprova AA
 * (4.5:1) e o axe-core NÃO pega: o fundo do selo tem alpha baixo e o axe
 * trata o stack como desconhecido. Só a medição in-page prova.
 *
 * A razão é calculada no browser real: cor do texto composta (alpha) sobre o
 * PIOR fundo do stack de ancestrais (backgroundColor + stops de gradiente),
 * por sua vez sobre o fundo sólido mais próximo. Nenhuma cor é fixada no
 * teste — se alguém trocar o token por algo que reprove AA, a spec quebra.
 *
 * Viewport mobile (390x844): é onde o gap foi reportado e onde as etiquetas
 * aparecem em `grid-cols-2` (texto mais espremido, mesma cor).
 */
test.use({ viewport: { width: 390, height: 844 } });

const THEMES = ['dark', 'light'] as const;

/** Seletor do selo de categoria dentro de #profile (skills grid). */
const BADGE = '#profile span.font-mono.rounded-full.inline-block';

/** Etiquetas citadas no gap da rodada. */
const CITADAS = ['BI', 'Data'];

const INJECT_CSS =
  '*, *::before, *::after { transition: none !important; opacity: 1 !important; transform: none !important; }';

/** Razão de contraste efetiva (pior caso) de um elemento, calculada in-page. */
const measure = (selector: string) => {
  const oklabToRgb = (L: number, a: number, b: number): [number, number, number] => {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.291485548 * b;
    const l = l_ ** 3;
    const m = m_ ** 3;
    const s = s_ ** 3;
    const lin = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    return lin.map((v) => {
      const c = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(v, 0), 1 / 2.4) - 0.055;
      return Math.min(255, Math.max(0, c * 255));
    }) as [number, number, number];
  };
  const parse = (c: string): number[] => {
    const ok = c.match(/oklab\(([^)]+)\)/);
    if (ok) {
      const parts = ok[1].split('/').map((x) => x.trim());
      const [L, a, b] = parts[0].split(/\s+/).map(Number);
      const alpha = parts[1] ? Number(parts[1]) : 1;
      return [...oklabToRgb(L, a, b), alpha];
    }
    // Chrome serializa color-mix() computado como color(srgb r g b / a)
    const srgb = c.match(/color\(srgb\s+([^)]+)\)/);
    if (srgb) {
      const p = srgb[1].split(/[\s/]+/).filter(Boolean).map((x) => parseFloat(x));
      return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1];
    }
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return [0, 0, 0, 0];
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map((x) => parseFloat(x));
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  };
  const over = (fg: number[], bg: number[]) => [
    fg[3] * fg[0] + (1 - fg[3]) * bg[0],
    fg[3] * fg[1] + (1 - fg[3]) * bg[1],
    fg[3] * fg[2] + (1 - fg[3]) * bg[2],
    1,
  ];
  const lum = (c: number[]) => {
    const f = (v: number) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a: number[], b: number[]) => {
    const l1 = lum(a);
    const l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const rgb = (c: number[]) => `rgb(${c.slice(0, 3).map((v) => Math.round(v)).join(',')})`;

  return [...document.querySelectorAll(selector)]
    .map((el) => {
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return null;
      const fg = parse(cs.color);
      const text = (el.textContent ?? '').trim();
      if (!text) return null;

      // fundo sólido mais próximo (empilhando backgroundColor dos ancestrais)
      let base = [255, 255, 255, 1];
      const stack: number[][] = [];
      let node: Element | null = el;
      while (node) {
        const c = parse(getComputedStyle(node).backgroundColor);
        if (c[3] > 0) stack.push(c);
        if (c[3] === 1) break;
        node = node.parentElement;
      }
      for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base);

      // pior caso: cada combinação de stops de gradiente (elemento + ancestrais)
      let chains: number[][][] = [[]];
      node = el;
      while (node) {
        const bi = getComputedStyle(node).backgroundImage;
        if (bi && bi !== 'none') {
          const stops = [
            ...bi.matchAll(/oklab\([^)]+\)|rgba?\([^)]+\)|color\(srgb[^)]+\)/g),
          ].map((m) => parse(m[0]));
          if (stops.length) chains = chains.flatMap((chain) => stops.map((s) => [...chain, s]));
        }
        node = node.parentElement;
      }
      // A cor do TEXTO também tem alpha (color-mix com transparent) e precisa
      // ser composta sobre o fundo antes de medir — sem isso a medição usa a
      // cor pura e infla a razão (era exatamente o que escondia o gap).
      let worst = { r: ratio(over(fg, base), base), bg: rgb(base) };
      for (const chain of chains) {
        const bg = chain.reduce((acc, s) => over(s, acc), base);
        const r = ratio(over(fg, bg), bg);
        if (r < worst.r) worst = { r, bg: rgb(bg) };
      }
      return { text, ratio: worst.r, fg: cs.color, bg: worst.bg };
    })
    .filter((m): m is { text: string; ratio: number; fg: string; bg: string } => m !== null);
};

for (const theme of THEMES) {
  test(`contrato AA da etiqueta de skill (${theme}, mobile)`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.addInitScript((t) => {
      window.localStorage.setItem('mc-theme', t);
      window.localStorage.setItem('mc-analytics-consent', 'declined');
    }, theme);
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    // a grid de skills entra com whileInView — rola até ela e espera a animação
    await page.locator(BADGE).first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(2500);
    await page.evaluate(async () => {
      for (let i = 0; i < 3; i++) {
        for (const a of document.getAnimations()) {
          try {
            a.finish();
          } catch {
            /* animação não finalizável */
          }
        }
        await new Promise((r) => setTimeout(r, 150));
      }
    });
    await page.addStyleTag({ content: INJECT_CSS });

    const medidas = await page.evaluate(measure, BADGE);
    for (const m of medidas) {
      console.log(
        `[skill-badge:${theme}] "${m.text}" ${m.ratio.toFixed(2)}:1 — fg=${m.fg} bg=${m.bg}`,
      );
    }

    expect(
      medidas.length,
      `nenhuma etiqueta encontrada em ${BADGE} (seletor mudou?)`,
    ).toBeGreaterThanOrEqual(8);

    // todas as etiquetas de categoria passam AA, não só as 2 do gap
    for (const m of medidas) {
      expect(
        Number(m.ratio.toFixed(2)),
        `etiqueta "${m.text}" (${theme}): ${m.ratio.toFixed(2)}:1 — fg=${m.fg} bg=${m.bg}`,
      ).toBeGreaterThanOrEqual(4.5);
    }

    // as 2 citadas no gap existem de fato e estão cobertas
    for (const citada of CITADAS) {
      const alvo = medidas.find((m) => m.text === citada);
      expect(alvo, `etiqueta "${citada}" (${theme}) não encontrada nos cards de skill`).toBeDefined();
      expect(
        Number(alvo!.ratio.toFixed(2)),
        `etiqueta "${citada}" (${theme}): ${alvo!.ratio.toFixed(2)}:1 — fg=${alvo!.fg} bg=${alvo!.bg}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
}