/**
 * Contrato do canonical da HOME — a rota mais importante do site.
 *
 * 04/12/2026, medido em produção (https://portifolio.seu.pet/): o canonical e os
 * dois hreflang saíam com `/index` no final (`.../index`). Causa: o layout raiz
 * declara `alternates.canonical: "./"`, que o Next resolve contra o pathname —
 * nas filhas (`/privacidade`, `/termos`, `/servico`) dá certo, na raiz devolve
 * `/index`. A home passava a ser uma página diferente da que o Google indexa.
 *
 * Este contrato resolve o metadado da home contra o `metadataBase` real, como o
 * Next faz no build, e exige que a URL final seja exatamente `SITE_URL + "/"`.
 */
import { describe, expect, it } from "vitest";
import { metadata } from "@/app/page";
import { SITE_URL } from "@/lib/types";

/** Resolve como o Next: URL relativa contra o metadataBase. */
function resolver(href: string): string {
  return new URL(href, `${SITE_URL}/`).href;
}

describe("canonical e hreflang da home", () => {
  it("canonical resolve para a raiz, sem /index", () => {
    expect(resolver(metadata.alternates?.canonical as string)).toBe(`${SITE_URL}/`);
  });

  it("nenhum alternate da home aponta para /index", () => {
    const canonico = resolver(metadata.alternates?.canonical as string);
    const langs = metadata.alternates?.languages as Record<string, string>;
    const todos = [
      ["canonical", canonico],
      ...Object.entries(langs).map(([k, v]) => [k, resolver(v)] as [string, string]),
    ];
    for (const [nome, url] of todos) {
      expect(url.endsWith("/index"), `${nome} terminou em /index: ${url}`).toBe(false);
    }
  });

  it("pt-BR e x-default apontam para a mesma home", () => {
    const langs = metadata.alternates?.languages as Record<string, string>;
    expect(resolver(langs["pt-BR"])).toBe(`${SITE_URL}/`);
    expect(resolver(langs["x-default"])).toBe(`${SITE_URL}/`);
  });

  it("nao regride para o relativo './' que gerava /index na raiz", () => {
    expect(metadata.alternates?.canonical).toBe("/");
  });
});