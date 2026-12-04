/**
 * Contrato do arquivo de verificação do IndexNow.
 *
 * 04/12/2026 — medido em produção: o workflow "SEO — indexacao (IndexNow)"
 * estava vermelho desde o merge de 48ab2f6 (07:25). Causa razi: a rotação de
 * chave fez `git mv` do arquivo antigo para o nome novo **sem trocar o
 * conteúdo**, então `https://portifolio.seu.pet/0b9ebda3….txt` servia
 * `88232e85…` (a chave ANTIGA, que já dá 404 no host). Somado à remoção do
 * fallback hardcoded do script e à ausência do secret `INDEXNOW_KEY` no
 * GitHub, `verifyKey()` nunca passava e a submissão abortava com exit 1.
 *
 * Este contrato prende a ponta local: o conteúdo do arquivo TEM de ser igual
 * ao nome, sem newline sobrando. Sem ele, o rename volta a passar em silêncio.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const PUBLIC_DIR = path.join(process.cwd(), "public");

/** Nome de arquivo de chave IndexNow: 32 hex, sem extensão .txt de outro tipo. */
const CHAVE_RE = /^[0-9a-f]{32}\.txt$/;

function arquivosDeChave(): string[] {
  return readdirSync(PUBLIC_DIR).filter((f) => CHAVE_RE.test(f));
}

describe("arquivo de verificação do IndexNow", () => {
  it("existe pelo menos um arquivo de chave em public/", () => {
    expect(arquivosDeChave().length).toBeGreaterThan(0);
  });

  it("o conteúdo do arquivo é igual ao nome (sem a extensão)", () => {
    const arquivos = arquivosDeChave();
    expect(arquivos.length).toBeGreaterThan(0);
    for (const arquivo of arquivos) {
      const chave = arquivo.replace(/\.txt$/, "");
      const conteudo = readFileSync(path.join(PUBLIC_DIR, arquivo), "utf8");
      expect(
        conteudo.trim(),
        `public/${arquivo} deveria conter ${chave}`,
      ).toBe(chave);
    }
  });

  it("não sobra newline no arquivo da chave", () => {
    for (const arquivo of arquivosDeChave()) {
      const cru = readFileSync(path.join(PUBLIC_DIR, arquivo), "utf8");
      expect(cru.endsWith("\n"), `public/${arquivo} termina com newline`).toBe(false);
    }
  });
});