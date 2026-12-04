import { test, expect } from '@playwright/test';

/**
 * Herói em MOBILE — achado visual 04/12/2026 (rodada worker ui):
 *
 * "Texto visível apresenta cursor de digitação ou truncamento ('Desenv|'),
 * prejudicando a leitura profissional. Corrigir para palavra completa."
 *
 * A animação caractere a caractere do TypeWriter mostrava, no quadro do MEIO
 * da digitação, uma palavra cortada colada no cursor. A cura (revelar só
 * palavras inteiras) é de apresentação; este spec mede o resultado REAL no
 * navegador, em viewport de celular, com a animação LIGADA:
 *
 *  1. grava TODO change do texto visível via MutationObserver (não amostra
 *     por polling — não perde quadro nenhum) durante ciclos completos da
 *     animação;
 *  2. exige que nenhum quadro contenha palavra pela metade (relativo à frase
 *     completa do aria-label da vez);
 *  3. exige que a frase COMPLETA chegue a ser exibida (a pausa existe);
 *  4. exige que o subtítulo não seja cortado na horizontal em 390px.
 */

const MOBILE = { width: 390, height: 844 };

/** Todo token visível precisa ser palavra inteira da frase; texto é prefixo dela. */
function semPalavraPelaMetade(visivel: string, frase: string): boolean {
  const palavras = new Set(frase.split(' '));
  const tokens = visivel.split(' ').filter((t) => t !== '');
  const soPalavrasInteiras = tokens.every((t) => palavras.has(t));
  const ePrefixo = frase.startsWith(visivel.replace(/\s+$/, ''));
  return soPalavrasInteiras && ePrefixo;
}

test.use({ viewport: MOBILE });

test('herói mobile: nenhum quadro mostra palavra pela metade ("Desenv|")', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });

  const subtitulo = page.locator('[role="text"][aria-label]').first();
  await expect(subtitulo).toBeVisible();

  // MutationObserver characterData+childList: capta CADA mudança de texto, sem
  // depender da cadência do polling. Cada amostra guarda o texto visível e o
  // aria-label (frase completa da vez) no mesmo quadro.
  await page.evaluate(() => {
    const alvo = document.querySelector('[role="text"][aria-label]');
    if (!(alvo instanceof HTMLElement)) throw new Error('subtítulo do herói não encontrado');
    const amostras: Array<{ visivel: string; label: string }> = [];
    (window as unknown as { __tw: typeof amostras }).__tw = amostras;
    const gravar = () => {
      amostras.push({ visivel: alvo.textContent ?? '', label: alvo.getAttribute('aria-label') ?? '' });
    };
    gravar();
    new MutationObserver(gravar).observe(alvo, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });

  // ciclos completos: 5 frases x (digitação + pausa 3s + deleção) — folga
  await page.waitForTimeout(12000);

  const amostras = await page.evaluate(
    () => (window as unknown as { __tw: Array<{ visivel: string; label: string }> }).__tw
  );

  expect(amostras.length, 'nenhum change de texto capturado — animação não rodou?').toBeGreaterThan(20);

  // 1. propriedade em TODOS os quadros
  const fracos = amostras.filter((a) => !semPalavraPelaMetade(a.visivel, a.label));
  expect(
    fracos.map((f) => JSON.stringify(f)).slice(0, 5),
    'quadros com palavra pela metade no herói mobile'
  ).toEqual([]);

  // 2. a frase completa chega a aparecer inteira (a pausa do efeito é real)
  const frasesCompletasVistas = new Set(
    amostras.filter((a) => a.visivel === a.label).map((a) => a.label)
  );
  expect(frasesCompletasVistas.size, 'frase completa nunca exibida por inteiro').toBeGreaterThan(0);

  // 3. mais de uma frase rodou (o ciclo não travou na primeira)
  const frasesVistas = new Set(amostras.map((a) => a.label));
  expect(frasesVistas.size, 'ciclo do TypeWriter não avançou de frase').toBeGreaterThan(1);
});

test('herói mobile: cursor decorativo não corta o texto na horizontal', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });

  const subtitulo = page.locator('[role="text"][aria-label]').first();
  await expect(subtitulo).toBeVisible();

  // cursor continua existindo e fora do nome acessível (contrato 26/11)
  const cursor = page.locator('[data-testid="typewriter-caret"]').first();
  await expect(cursor).toHaveAttribute('aria-hidden', 'true');

  // sem corte horizontal: o texto quebra linha, não é truncado (390px)
  const medida = await subtitulo.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
  }));
  expect(
    medida.scrollWidth,
    `subtítulo cortado na horizontal em 390px (scrollWidth ${medida.scrollWidth} > clientWidth ${medida.clientWidth})`
  ).toBeLessThanOrEqual(medida.clientWidth + 2);
});