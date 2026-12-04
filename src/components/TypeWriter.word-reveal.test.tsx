import { describe, it, expect, vi } from "vitest";
import { render, act } from "@testing-library/react";
import { TypeWriter } from "./TypeWriter";

/**
 * Contrato da REVELAÇÃO por palavras inteiras — achado visual 04/12/2026
 * (ronda worker ui, mobile):
 *
 * "Texto visível apresenta cursor de digitação ou truncamento ('Desenv|'),
 * prejudicando a leitura profissional. Corrigir para palavra completa
 * (ex: 'Desenvolvedor')."
 *
 * O disparo capturou o quadro no MEIO da digitação: 6 caracteres + cursor
 * piscante. A frase real é "Desenvolvedor Full Stack & Analista de Dados —
 * Brasília/DF"; caractere a caractere, o quadro intermediário mostrava "Desenv|".
 * A cura (revelarPalavrasInteiras) clipa a revelação no último limite de palavra.
 *
 * Estes testes travam a propriedade, não um caso: em NENHUM quadro — digitando
 * ou apagando — o texto visível contém palavra pela metade.
 */

const FRASE_PT = "Desenvolvedor Full Stack & Analista de Dados — Brasília/DF";

/** Um tick por ciclo act (mesma mecânica de TypeWriter.test.tsx). */
function passo(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function digitavel(container: HTMLElement): string {
  const span = container.querySelector('[role="text"]') as HTMLElement;
  expect(span, "nó role=text do subtítulo não encontrado").toBeTruthy();
  // o cursor é span sem texto: textContent == texto visível revelado
  return span.textContent ?? "";
}

/** Propriedade: todo token visível é palavra INTEIRA da frase, e não há texto inventado. */
function semPalavraPelaMetade(visivel: string, frase: string): boolean {
  const palavras = new Set(frase.split(" "));
  const tokens = visivel.split(" ").filter((t) => t !== "");
  const soPalavrasInteiras = tokens.every((t) => palavras.has(t));
  const ePrefixo = frase.startsWith(visivel.replace(/\s+$/, ""));
  return soPalavrasInteiras && ePrefixo;
}

describe("TypeWriter — revelação só de palavras inteiras", () => {
  it("digitando: nenhum quadro mostra palavra pela metade ('Desenv' não pode aparecer)", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <TypeWriter phrases={[FRASE_PT]} speed={10} deleteSpeed={10} pauseDuration={10} />
      );
      const amostras: string[] = [];
      for (let i = 0; i < FRASE_PT.length; i++) {
        passo(10);
        amostras.push(digitavel(container));
      }
      for (const amostra of amostras) {
        expect(
          semPalavraPelaMetade(amostra, FRASE_PT),
          `quadro com palavra pela metade: "${amostra}"`
        ).toBe(true);
      }
      // o achado original, explicitamente: "Desenv" sozinho nunca é renderizado
      expect(amostras.some((a) => a === "Desenv")).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a palavra fecha sem esperar o espaço seguinte ('Desenvolvedor' aparece inteira)", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <TypeWriter phrases={[FRASE_PT]} speed={10} deleteSpeed={10} pauseDuration={10} />
      );
      for (let i = 0; i < "Desenvolvedor".length; i++) passo(10); // 12 chars, espaço ainda não digitado
      expect(digitavel(container)).toBe("Desenvolvedor");
    } finally {
      vi.useRealTimers();
    }
  });

  it("antes da primeira palavra fechar, o visível fica vazio (nada de 'D' ou 'De' soltos)", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <TypeWriter phrases={[FRASE_PT]} speed={10} deleteSpeed={10} pauseDuration={10} />
      );
      for (let i = 1; i < "Desenvolvedor".length; i++) {
        passo(10);
        expect(digitavel(container)).toBe("");
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("a frase COMPLETA aparece inteira no fim da digitação (a última palavra inclusa)", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <TypeWriter phrases={[FRASE_PT]} speed={10} deleteSpeed={10} pauseDuration={50} />
      );
      for (let i = 0; i < FRASE_PT.length; i++) passo(10);
      expect(digitavel(container)).toBe(FRASE_PT);
      // e o aria-label continua sendo a frase inteira em todos os quadros
      const span = container.querySelector('[role="text"]') as HTMLElement;
      expect(span.getAttribute("aria-label")).toBe(FRASE_PT);
    } finally {
      vi.useRealTimers();
    }
  });

  it("apagando: nenhum quadro mostra palavra pela metade", () => {
    vi.useFakeTimers();
    try {
      const frase = "AB CD";
      const { container } = render(
        <TypeWriter phrases={[frase]} speed={10} deleteSpeed={10} pauseDuration={10} />
      );
      for (let i = 0; i < frase.length; i++) passo(10); // digita "AB CD"
      passo(10); // pausa → entra em deleção
      const amostras: string[] = [digitavel(container)];
      for (let i = 0; i < frase.length; i++) {
        passo(10);
        amostras.push(digitavel(container));
      }
      for (const amostra of amostras) {
        expect(
          semPalavraPelaMetade(amostra, frase),
          `quadro de deleção com palavra pela metade: "${amostra}"`
        ).toBe(true);
      }
      // o quadro intermediário "AB C" (palavra pela metade) não pode existir
      expect(amostras).not.toContain("AB C");
      expect(amostras[amostras.length - 1]).toBe("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("frase de palavra única: nada aparece até a palavra estar completa", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <TypeWriter phrases={["Brasília"]} speed={10} deleteSpeed={10} pauseDuration={10} />
      );
      for (let i = 1; i < "Brasília".length; i++) {
        passo(10);
        expect(digitavel(container)).toBe("");
      }
      passo(10); // último caractere
      expect(digitavel(container)).toBe("Brasília");
    } finally {
      vi.useRealTimers();
    }
  });
});