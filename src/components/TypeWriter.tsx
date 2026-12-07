"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface TypeWriterProps {
  phrases: string[];
  className?: string;
  speed?: number;
  deleteSpeed?: number;
  pauseDuration?: number;
}

/**
 * Recorte que só exibe palavras inteiras.
 *
 * Achado visual 04/12/2026 (ronda mobile): o quadro no MEIO da digitação mostrava
 * "Desenv|" — palavra pela metade colada no cursor, lido como truncamento/lixo de
 * edição. A regra: enquanto a palavra atual está sendo digitada (ou apagada), o
 * texto visível para no último limite de palavra — o cursor pisca no lugar e a
 * palavra aparece completa de uma vez. A frase inteira (fim da digitação, durante
 * a pausa) e a palavra recém-fechada aparecem sem esperar o próximo espaço.
 *
 * Achado visual 07/12/2026 (mobile): durante a deleção, "Desenvolvedor Full Stack &"
 * ficava com o cursor após o "&" ("Desenvolvedor Full Stack & |"), porque "&" é
 * tratado como palavra (tem espaço depois). Regra extra: durante deleção, se o
 * último "token" após o último espaço for apenas símbolo (&, |, —, etc.), ocultá-lo.
 */
function revelarPalavrasInteiras(digitado: string, frase: string, isDeleting: boolean): string {
  if (digitado === frase) return digitado;
  const proximo = frase.charAt(digitado.length);
  if (proximo === " " || proximo === "") return digitado;
  const corte = digitado.lastIndexOf(" ");
  let resultado = corte === -1 ? "" : digitado.slice(0, corte + 1);
  // Durante deleção: se o último token for só símbolo (&, |, —, etc.), remover
  if (isDeleting && corte !== -1) {
    const ultimoToken = digitado.slice(corte + 1);
    if (/^[\&\|\—\-\~\*\+\=\<\>]+$/.test(ultimoToken.trim())) {
      resultado = digitado.slice(0, corte + 1);
    }
  }
  return resultado;
}

export function TypeWriter({
  phrases,
  className = "",
  speed = 40,
  deleteSpeed = 25,
  pauseDuration = 2000,
}: TypeWriterProps) {
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [currentText, setCurrentText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  // Acessibilidade: usuário com prefers-reduced-motion não vê cursor piscando
  // (também estabiliza o fullPage screenshot dos testes visuais)
  const prefersReducedMotion = useReducedMotion();

  // Se as frases mudaram (ex: troca de locale PT/EN), reinicia a digitação
  // com as novas frases — senão continua mostrando o idioma antigo.
  const phrasesKey = phrases.join("|");
  const [lastKey, setLastKey] = useState(phrasesKey);
  // Ajuste de estado durante o render (padrão React para prop que mudou):
  // evita `setState` síncrono dentro de efeito (react-hooks/set-state-in-effect).
  if (phrasesKey !== lastKey) {
    setLastKey(phrasesKey);
    setCurrentText("");
    setIsDeleting(false);
    setCurrentPhraseIndex(0);
  }

  const tick = useCallback(() => {
    const fullText = phrases[currentPhraseIndex];

    if (isDeleting) {
      setCurrentText(fullText.substring(0, currentText.length - 1));
    } else {
      setCurrentText(fullText.substring(0, currentText.length + 1));
    }
  }, [currentPhraseIndex, currentText, isDeleting, phrases]);

  // Acessibilidade (WCAG 2.3.3): prefers-reduced-motion → frase completa estática.
  // Derivado no render (não em efeito) — sem setState síncrono em efeito.
  // Com animação ligada, a revelação é somente de palavras inteiras (ver
  // `revelarPalavrasInteiras`): nenhum quadro mostra "Desenv|" nem "& |".
  const displayedText = prefersReducedMotion
    ? phrases[0]
    : revelarPalavrasInteiras(currentText, phrases[currentPhraseIndex], isDeleting);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const fullText = phrases[currentPhraseIndex];

    if (!isDeleting && currentText === fullText) {
      const timeout = setTimeout(() => setIsDeleting(true), pauseDuration);
      return () => clearTimeout(timeout);
    }

    if (isDeleting && currentText === "") {
      const timeout = setTimeout(() => {
        setIsDeleting(false);
        setCurrentPhraseIndex((prev) => (prev + 1) % phrases.length);
      }, 300);
      return () => clearTimeout(timeout);
    }

    const timeout = setTimeout(tick, isDeleting ? deleteSpeed : speed);
    return () => clearTimeout(timeout);
  }, [currentText, isDeleting, currentPhraseIndex, phrases, tick, speed, deleteSpeed, pauseDuration]);

  return (
    <span
      className={className}
      role="text"
      aria-label={phrases[currentPhraseIndex]}
    >
      {displayedText}
      {/* Cursor de digitação: puramente decorativo. Sem aria-hidden, leitores de
          tela anunciam o pipe ("|") como conteúdo do subtítulo — o achado visual
          de 26/11 também confundiu o cursor com placeholder de edição. */}
      <motion.span
        aria-hidden="true"
        data-testid="typewriter-caret"
        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: [1, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, repeatType: "reverse" }}
        className="inline-block w-[2px] h-[1em] bg-[var(--accent)] ml-0.5 align-middle"
      />
    </span>
  );
}
