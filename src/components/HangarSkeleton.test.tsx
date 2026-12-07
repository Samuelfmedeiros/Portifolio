/**
 * Contrato do HangarSkeleton (src/components/HangarSkeleton.tsx).
 *
 * O fallback de `Suspense` da seção de projetos estava em 25% de cobertura:
 * a página importa, mas nada exercitava o que o esqueleto PROMETE ao usuário
 * enquanto os repos não chegam. São três coisas que quebram silenciosamente:
 *
 *  1. o título tem de sair traduzido (chave `projects.section.title`) — cair no
 *     fallback/na chave crua deixa o PT e o EN mostrando texto diferente do
 *     resto da página;
 *  2. a grade de placeholders precisa existir e ter a contagem certa (6) — sem
 *     eles o layout da saltos quando o `ProjectHangar` entra;
 *  3. os placeholders são decorativos (`aria-hidden`) e não podem vazar para
 *     leitores de tela como conteúdo.
 */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { HangarSkeleton } from "./HangarSkeleton";
import { GlassSkeleton, Skeleton } from "./Skeleton";
import { LanguageContext, translate } from "@/lib/i18n";

function renderPt(locale: "pt" | "en" = "pt") {
  return render(
    <LanguageContext.Provider
      value={{
        locale,
        setLocale: () => {},
        toggle: () => {},
        t: (key, fallback) => translate(locale, key, fallback),
      }}
    >
      <HangarSkeleton />
    </LanguageContext.Provider>
  );
}

describe("HangarSkeleton", () => {
  it("renderiza o título da seção traduzido (PT)", () => {
    renderPt("pt");
    const h2 = screen.getByRole("heading", { level: 2 });
    expect(h2.textContent).toBe("▸ PROJETOS");
    expect(h2.className).toContain("text-[var(--accent)]");
  });

  it("renderiza o título da seção traduzido (EN)", () => {
    renderPt("en");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("▸ PROJECTS");
  });

  it("mostra 6 placeholders — a conta que segura o layout até o Hangar entrar", () => {
    const { container } = renderPt();
    const grade = container.querySelector(".grid") as HTMLElement;
    expect(grade).not.toBeNull();
    expect(grade.querySelectorAll(":scope > *")).toHaveLength(6);
  });

  it("os placeholders são decorativos: sem texto e pulsando", () => {
    renderPt();
    const cartoes = document.querySelectorAll(".animate-pulse");
    // 6 cards × 3 linhas = 18 elementos pulsando, nenhum com texto dentro
    expect(cartoes.length).toBeGreaterThanOrEqual(18);
    for (const linha of Array.from(cartoes)) {
      expect(linha.textContent?.trim()).toBe("");
    }
    // nenhuma chave crua de dicionário vaza na tela
    const chavesCruas = Array.from(document.querySelectorAll("*")).filter(
      (el) => el.textContent === "projects.section.title",
    );
    expect(chavesCruas).toHaveLength(0);
  });

  it("sem provider de idioma cai no fallback do dicionário, sem estourar", () => {
    render(<HangarSkeleton />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("▸ PROJETOS");
  });
});

describe("Skeleton / GlassSkeleton (usados pelo fallback)", () => {
  it("GlassSkeleton empilha 3 linhas e aceita className extra", () => {
    const { container } = render(<GlassSkeleton className="extra" />);
    const cartao = container.firstElementChild as HTMLElement;
    expect(cartao.className).toContain("extra");
    expect(cartao.querySelectorAll(".animate-pulse")).toHaveLength(3);
  });

  it("Skeleton sem className mantém só a base", () => {
    const { container } = render(<Skeleton />);
    const linha = container.firstElementChild as HTMLElement;
    expect(linha.className).toBe("animate-pulse bg-[var(--border)] rounded ");
  });
});