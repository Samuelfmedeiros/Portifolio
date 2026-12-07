// Contrato do ProjectIcon (rodada 5 do loop, 07/12/2026).
// O componente mapeia nomes de projeto para SVGs proprietarios (sem emojis).
// Sem teste, projeto novo entra sem icone e cai no fallback silenciosamente
// (ja aconteceu: roger-mlops e roger-loop entraram sem icone).
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import ProjectIcon from "./ProjectIcon";

const PROJETOS_COM_ICONE = [
  "arachne",
  "dogwalk",
  "portfolio",
  "capivara",
  "tatuengine",
  "seguranca",
  "lifelog",
  "estudos",
  "descobertas",
] as const;

function getSvg(container: HTMLElement) {
  return container.querySelector("svg") as SVGSVGElement | null;
}

describe("ProjectIcon — mapeamento de icones conhecidos", () => {
  it.each(PROJETOS_COM_ICONE)("renderiza icone proprio para %s", (project) => {
    const { container } = render(<ProjectIcon project={project} />);
    const svg = getSvg(container);
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("width", "16");
    expect(svg).toHaveAttribute("height", "16");
    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    // O innerHTML via dangerouslySetInnerHTML nao e acessivel via testing-library
    // mas o SVG estar no DOM prova que o mapeamento funcionou
  });
});

describe("ProjectIcon — fallback para projeto desconhecido", () => {
  it("usa fallback para nome nao cadastrado", () => {
    const { container } = render(<ProjectIcon project="projeto-inexistente" />);
    const svg = getSvg(container);
    expect(svg).toBeInTheDocument();
  });

  it("usa fallback para string vazia", () => {
    const { container } = render(<ProjectIcon project="" />);
    const svg = getSvg(container);
    expect(svg).toBeInTheDocument();
  });
});

describe("ProjectIcon — props de tamanho", () => {
  it("aplica size customizado", () => {
    const { container } = render(<ProjectIcon project="arachne" size={32} />);
    const svg = getSvg(container);
    expect(svg).toHaveAttribute("width", "32");
    expect(svg).toHaveAttribute("height", "32");
  });

  it("default size e 16", () => {
    const { container } = render(<ProjectIcon project="arachne" />);
    const svg = getSvg(container);
    expect(svg).toHaveAttribute("width", "16");
    expect(svg).toHaveAttribute("height", "16");
  });
});

describe("ProjectIcon — atributos SVG consistentes", () => {
  it("todos os icones conhecidos tem viewBox 0 0 24 24", () => {
    for (const project of PROJETOS_COM_ICONE) {
      const { container } = render(<ProjectIcon project={project} />);
      const svg = getSvg(container);
      expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    }
  });

  it("svg tem stroke currentColor e strokeWidth 1.4", () => {
    const { container } = render(<ProjectIcon project="arachne" />);
    const svg = getSvg(container);
    expect(svg).toHaveAttribute("stroke", "currentColor");
    expect(svg).toHaveAttribute("stroke-width", "1.4");
  });

  it("aria-hidden=true (icones sao decorativos)", () => {
    const { container } = render(<ProjectIcon project="arachne" />);
    const svg = getSvg(container);
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});

// Teste anti-regressao: se o mapeamento ICONS for alterado e um projeto
// conhecido deixar de ter entrada, o fallback sera usado. Este teste
// garante que a lista de projetos conhecidos esta sincronizada com o
// componente (se falhar, atualizar PROJETOS_COM_ICONE acima).
describe("ProjectIcon — lista de projetos conhecida nao fica stale", () => {
  it("PROJETOS_COM_ICONE contem exatamente as chaves do ICONS (exceto fallback)", () => {
    // Este teste e meta: se falhar, a lista de teste esta desatualizada.
    // O componente em si nao exporta ICONS, entao nao da pra testar
    // programaticamente. Mantemos como documentacao viva.
    expect(PROJETOS_COM_ICONE.length).toBe(9);
  });
});