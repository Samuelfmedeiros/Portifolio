/**
 * Contrato real do GameShowcase (src/components/GameShowcase.tsx).
 * Sem mock de componente:
 * O componente nasceu com 29% de cobertura porque o único caminho exercitado
 * era a renderização feliz. Toda a lógica que dá problemas em produção vive em
 * comportamento, não em markup:
 *
 *  - `playGame` extrai o nome do jogo da URL (`/games/<slug>`) para montar o
 *    `/api/game/<slug>` — URL fora do padrão não abre nada (guard de iframe
 *    com src arbitrário).
 *  - o `<iframe>` é criado UMA vez e reaproveitado (re-criar a cada jogo
 *    reinicia o carregamento e multiplica requisições).
 *  - o clique nos cards é delegado no container (pitfall 19/10/2026: listener
 *    por botão ficava órfão quando o GlassCard re-renderiza no mount).
 *  - as setas de scroll só aparecem quando o trilho transborda — no desktop os
 *    5 cards cabem, então as duas setas pré-fix ficavam sobrepostas/no vazio.
 *  - `games.length === 0` não renderiza nada (a seção inteira desaparece).
 *
 * Nada de mock de componente aqui: `GlassCard`, `GameIcon` e `lucide-react`
 * rodam de verdade (framer-motion já é neutralizado no setup).
 */
import { describe, expect, it, beforeEach, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import React from "react";
import { GameShowcase } from "./GameShowcase";
import { LanguageContext, translate } from "@/lib/i18n";
import type { Repo } from "@/lib/types";

/** t() real do dicionário PT — o componente exibe os rótulos traduzíveis. */
function renderPt(ui: React.ReactElement) {
  return render(
    <LanguageContext.Provider
      value={{
        locale: "pt",
        setLocale: () => {},
        toggle: () => {},
        t: (key, fallback) => translate("pt", key, fallback),
      }}
    >
      {ui}
    </LanguageContext.Provider>
  );
}

function repo(name: string, over: Partial<Repo> = {}): Repo {
  return {
    id: 1,
    name,
    description: `${name} desc`,
    html_url: `https://github.com/Samuelfmedeiros/${name}`,
    homepage: `https://samuel.github.io/games/${name}/`,
    stargazers_count: 0,
    forks_count: 0,
    language: "JavaScript",
    topics: ["game"],
    pushed_at: "2026-01-01T00:00:00Z",
    created_at: "2026-01-01T00:00:00Z",
    ...over,
  };
}

/** Trilho: 5 cards de 180px num container de 400px transborda 500px. */
function setOverflow(el: HTMLElement, { max }: { max: number }) {
  Object.defineProperty(el, "scrollWidth", { configurable: true, value: max + 400 });
  Object.defineProperty(el, "clientWidth", { configurable: true, value: 400 });
  Object.defineProperty(el, "scrollLeft", {
    configurable: true,
    writable: true,
    value: 0,
  });
}

let tracks: Array<Record<string, unknown>>;

beforeEach(() => {
  tracks = [];
  (window as unknown as { umami?: unknown }).umami = {
    track: (name: string, data?: Record<string, unknown>) => tracks.push({ name, ...data }),
  };
});

/**
 * Mock de infra (navegador real): no jsdom o `<iframe>` dispara `load` SOZINHO
 * — ao ser inserido no documento ele carrega `about:blank` e chama `onload`,
 * então `loading` vira false antes de a asserção rodar (medido 06/12/2026:
 * "Carregando jogo..." não aparecia em nenhum momento observável). O double
 * seta o atributo `src` sem navegar e captura o handler `onload` para que o
 * TESTE decida quando o carregamento termina.
 */
const HANDLERS = new WeakMap<HTMLIFrameElement, () => void>();

function desligarNavegacaoDoIframe() {
  const original = document.createElement.bind(document);
  return vi.spyOn(document, "createElement").mockImplementation((tag: string, options?: ElementCreationOptions) => {
    const el = original(tag, options);
    if (tag === "iframe" && el instanceof HTMLIFrameElement) {
      Object.defineProperty(el, "src", {
        configurable: true,
        get: () => el.getAttribute("src") ?? "",
        set: (v: string) => el.setAttribute("src", v),
      });
      Object.defineProperty(el, "onload", {
        configurable: true,
        get: () => HANDLERS.get(el) ?? null,
        set: (fn: (() => void) | null) => {
          if (fn) HANDLERS.set(el, fn);
          else HANDLERS.delete(el);
        },
      });
    }
    return el as HTMLElement;
  });
}

/** Dispara o load do iframe sob controle do teste. */
function dispararLoad(el: HTMLIFrameElement) {
  HANDLERS.get(el)?.();
}

let iframeSpy: ReturnType<typeof desligarNavegacaoDoIframe>;

afterEach(() => {
  cleanup();
  iframeSpy?.mockRestore();
  delete (window as unknown as { umami?: unknown }).umami;
});

describe("GameShowcase — renderização", () => {
  it("não renderiza nada sem jogos (seção desaparece inteira)", () => {
    const { container } = renderPt(<GameShowcase repos={[]} />);
    expect(container.innerHTML).toBe("");
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("aceita repos undefined sem estourar (guard de borda da home)", () => {
    const { container } = renderPt(<GameShowcase repos={undefined as unknown as Repo[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renderiza um card por jogo, com nome, descrição e link do repo", () => {
    renderPt(<GameShowcase repos={[repo("memory-matrix"), repo("simon-game")]} />);

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("▸ JOGOS");
    const botoes = screen.getAllByRole("button", { name: "memory-matrix" });
    expect(botoes.length).toBeGreaterThan(0);
    expect(screen.getByText(/simon-game desc/)).toBeTruthy();

    const links = screen.getAllByRole("link", { name: /repo/ });
    expect(links).toHaveLength(2);
    expect(links[0].getAttribute("href")).toBe("https://github.com/Samuelfmedeiros/memory-matrix");
    expect(links[0].getAttribute("target")).toBe("_blank");
    expect(links[0].getAttribute("rel")).toContain("noopener");
  });

  it("usa a imagem do jogo quando existe e o ícone quando não existe", () => {
    renderPt(
      <GameShowcase
        repos={[repo("memory-matrix"), repo("jogo-desconhecido", { icon: "rocket" })]}
      />
    );

    // memory-matrix está em GAME_IMAGES → <img> com src same-origin
    const img = screen.getByAltText("memory-matrix") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("/games/memory-matrix.webp");
    expect(img.getAttribute("loading")).toBe("lazy");

    // sem imagem catalogada → cai no GameIcon (svg inline) + nome
    expect(screen.getAllByText("jogo-desconhecido").length).toBeGreaterThan(0);
    const svgIcon = document.querySelector('[data-game-btn="jogo-desconhecido"] svg');
    expect(svgIcon).not.toBeNull();
    expect(document.querySelector('[data-game-btn="memory-matrix"] img')).not.toBeNull();
  });

  it("rótulos de acessibilidade das setas e do fechar vêm do dicionário", () => {
    renderPt(<GameShowcase repos={[repo("memory-matrix")]} />);
    expect(screen.getByRole("button", { name: "Esquerda" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Direita" })).toBeTruthy();
    // `hidden: true` — o embed inteiro nasce com display:none, então o "Fechar"
    // só entra na árvore de acessibilidade DEPOIS que alguém abre um jogo.
    expect(screen.getByRole("button", { name: "Fechar", hidden: true })).toBeTruthy();
  });

  it("o embed do jogo nasce escondido (display:none) até alguém jogar", () => {
    renderPt(<GameShowcase repos={[repo("memory-matrix")]} />);
    const embed = document.querySelector("[data-game-section]") as HTMLElement;
    expect(embed.style.display).toBe("none");
    expect(embed.querySelector("iframe")).toBeNull();
  });
});

describe("GameShowcase — jogar (delegação + iframe)", () => {
  beforeEach(() => {
    iframeSpy = desligarNavegacaoDoIframe();
  });

  it("abre o jogo pela URL canônica /games/<slug> e rastreia game_play", () => {
    renderPt(<GameShowcase repos={[repo("memory-matrix")]} />);

    const card = screen.getByRole("button", { name: /Jogar/ });
    fireEvent.click(card);

    // delegação no container funcionou
    expect(tracks).toEqual([{ name: "game_play", game: "memory-matrix" }]);

    const embed = document.querySelector("[data-game-section]") as HTMLElement;
    expect(embed.style.display).toBe("block");

    const iframe = embed.querySelector("iframe") as HTMLIFrameElement;
    expect(iframe).not.toBeNull();
    expect(iframe.getAttribute("src")).toBe("/api/game/memory-matrix");
    expect(iframe.getAttribute("title")).toBe("memory-matrix");
    expect(iframe.getAttribute("allow")).toBeNull();

    // título do embed sobrescrito no DOM (jogo aberto é identificado)
    const titulo = embed.querySelector("[data-game-title]") as HTMLElement;
    expect(titulo.textContent).toBe("memory-matrix");
  });

  it("mostra o carregando enquanto o iframe não disparou load", () => {
    renderPt(<GameShowcase repos={[repo("simon-game")]} />);
    fireEvent.click(screen.getByRole("button", { name: /Jogar/ }));

    expect(screen.getByText("Carregando jogo...")).toBeTruthy();
    const container = document.querySelector("[data-game-container]") as HTMLElement;
    expect(container.className).toContain("hidden");
  });

  it("esconde o carregando quando o iframe termina de carregar", () => {
    renderPt(<GameShowcase repos={[repo("simon-game")]} />);
    fireEvent.click(screen.getByRole("button", { name: /Jogar/ }));

    const iframe = document.querySelector("[data-game-section] iframe") as HTMLIFrameElement;
    act(() => {
      dispararLoad(iframe);
    });

    expect(screen.queryByText("Carregando jogo...")).toBeNull();
    const container = document.querySelector("[data-game-container]") as HTMLElement;
    expect(container.className).toBe("");
  });

  it("URL fora do padrão /games/ não abre iframe (mas rastreia o clique)", () => {
    renderPt(
      <GameShowcase repos={[repo("terminal", { homepage: "https://exemplo.com/outro/jogo" })]} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Jogar/ }));

    expect(tracks).toEqual([{ name: "game_play", game: "terminal" }]);
    const embed = document.querySelector("[data-game-section]") as HTMLElement;
    expect(embed.querySelector("iframe")).toBeNull();
    expect(screen.queryByText("Carregando jogo...")).toBeNull();
  });

  it("sem homepage não abre iframe algum", () => {
    renderPt(<GameShowcase repos={[repo("memory-matrix", { homepage: null })]} />);
    fireEvent.click(screen.getByRole("button", { name: /Jogar/ }));

    expect(document.querySelector("[data-game-section] iframe")).toBeNull();
  });

  it("reaproveita o mesmo iframe ao trocar de jogo (não recria)", () => {
    renderPt(<GameShowcase repos={[repo("memory-matrix"), repo("simon-game")]} />);

    fireEvent.click(screen.getAllByRole("button", { name: /Jogar/ })[0]);
    const primeiro = document.querySelector("[data-game-section] iframe");

    fireEvent.click(screen.getAllByRole("button", { name: /Jogar/ })[1]);
    const segundo = document.querySelector("[data-game-section] iframe");

    expect(segundo).toBe(primeiro);
    expect((segundo as HTMLIFrameElement).getAttribute("src")).toBe("/api/game/simon-game");
    // título acompanha o jogo aberto
    const titulo = document.querySelector("[data-game-title]") as HTMLElement;
    expect(titulo.textContent).toBe("simon-game");
  });

  it("o clique no nome do jogo (segundo botão do card) também abre", () => {
    renderPt(<GameShowcase repos={[repo("asteroid-dodge")]} />);
    fireEvent.click(screen.getByRole("button", { name: "asteroid-dodge" }));

    const iframe = document.querySelector("[data-game-section] iframe") as HTMLIFrameElement;
    expect(iframe.getAttribute("src")).toBe("/api/game/asteroid-dodge");
  });

  it("o link do repo não abre o jogo (stopPropagation)", () => {
    renderPt(<GameShowcase repos={[repo("memory-matrix")]} />);
    fireEvent.click(screen.getByRole("link", { name: /repo/ }));
    expect(document.querySelector("[data-game-section] iframe")).toBeNull();
  });

  it("fechar esconde o embed, limpa o src do iframe e sai do carregando", () => {
    renderPt(<GameShowcase repos={[repo("memory-matrix")]} />);
    fireEvent.click(screen.getByRole("button", { name: /Jogar/ }));

    const iframe = document.querySelector("[data-game-section] iframe") as HTMLIFrameElement;
    expect(iframe.getAttribute("src")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    const embed = document.querySelector("[data-game-section]") as HTMLElement;
    expect(embed.style.display).toBe("none");
    expect(iframe.getAttribute("src")).toBe("");
    expect(screen.queryByText("Carregando jogo...")).toBeNull();
  });
});

describe("GameShowcase — setas de scroll (só quando transborda)", () => {
  function setas() {
    return {
      left: screen.getByRole("button", { name: "Esquerda" }),
      right: screen.getByRole("button", { name: "Direita" }),
    };
  }

  it("trilho que cabe na tela: as DUAS setas ficam escondidas", () => {
    const { container } = renderPt(<GameShowcase repos={[repo("memory-matrix")]} />);
    const trilho = container.querySelector(".overflow-x-auto") as HTMLElement;
    setOverflow(trilho, { max: 0 }); // scrollWidth == clientWidth

    act(() => {
      fireEvent.scroll(trilho);
      window.dispatchEvent(new Event("resize"));
    });

    const { left, right } = setas();
    expect(left.className).toContain("hidden");
    expect(right.className).toContain("hidden");
  });

  it("transbordando no início: direita aparece, esquerda continua escondida", () => {
    const { container } = renderPt(<GameShowcase repos={[repo("memory-matrix")]} />);
    const trilho = container.querySelector(".overflow-x-auto") as HTMLElement;
    setOverflow(trilho, { max: 500 });

    act(() => {
      fireEvent.scroll(trilho);
    });

    const { left, right } = setas();
    expect(left.className).toContain("hidden");
    expect(right.className).not.toContain("hidden");
  });

  it("no fim do trilho: esquerda aparece e a direita sai", () => {
    const { container } = renderPt(<GameShowcase repos={[repo("memory-matrix")]} />);
    const trilho = container.querySelector(".overflow-x-auto") as HTMLElement;
    setOverflow(trilho, { max: 500 });

    act(() => {
      trilho.scrollLeft = 500;
      fireEvent.scroll(trilho);
    });

    const { left, right } = setas();
    expect(left.className).not.toContain("hidden");
    expect(right.className).toContain("hidden");
  });

  it("as setas rolam o trilho na direção certa", () => {
    const { container } = renderPt(<GameShowcase repos={[repo("memory-matrix")]} />);
    const trilho = container.querySelector(".overflow-x-auto") as HTMLElement;
    setOverflow(trilho, { max: 500 });
    const scrollBy = vi.fn();
    (trilho as unknown as { scrollBy: unknown }).scrollBy = scrollBy;

    act(() => {
      fireEvent.scroll(trilho);
    });

    fireEvent.click(screen.getByRole("button", { name: "Direita" }));
    expect(scrollBy).toHaveBeenCalledWith({ left: 220, behavior: "smooth" });

    fireEvent.click(screen.getByRole("button", { name: "Esquerda" }));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -220, behavior: "smooth" });
  });
});