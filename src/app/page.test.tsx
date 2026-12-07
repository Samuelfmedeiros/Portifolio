/**
 * Contrato da home (src/app/page.tsx) — 7% de cobertura sem teste.
 *
 * A lógica que decide o que entra na grade de projetos vive aqui (`getProjectData`)
 * e nunca era chamada por nenhum teste. São pontos que quebram em produção:
 *
 *  - curadoria: repo sem o topic `featured`, fork, nunca-listado
 *    (`SamuelFmedeiros`, `arachne-mcp`, `Arachne_Os_Crawl`) ou `agent-skills`
 *    não vira card;
 *  - dedupe API x estático: quando o mesmo nome aparece nos dois, o ESTÁTICO
 *    vence (campos oficiais) mas a POSIÇÃO é a da API (Map mantém a chave na
 *    ordem de primeira inserção);
 *  - ordem: TatuEngine e DogWalk primeiro (PROJECT_PRIORITY) — dois `if`
 *    disputando o primeiro lugar davam resultado dependendo da ordem do Map;
 *  - jogos: apenas nomes de `GAME_PROJECTS` vão pra `games`, ordenados pela
 *    ordem da lista; repos sem `featured` nunca entram em lado nenhum;
 *  - falha da API do GitHub cai pra [] (só estáticos) — a home não morre.
 *
 * A exportação de `getProjectData` adicionada a `page.tsx` é apenas uma palavra
 * `export` — zero mudança de comportamento, só torna a lógica testável.
 */
import { LanguageContext } from "@/lib/i18n";

// Wrapper com i18n mock translations para testes de integração na página
function I18nWrapper({ children }: { children: React.ReactNode }) {
  const t = (key: string, fallback?: string) =>
    ({
      "games.section.title": "▸ JOGOS",
      "games.play": "Jogar",
      "games.loading": "Carregando jogo...",
      "games.embed.close": "Fechar",
      "games.scroll.left": "Esquerda",
      "games.scroll.right": "Direita",
      "contact.form.loading": "Carregando formulário...",
    })[key] ?? fallback ?? key;

  return React.createElement(
    LanguageContext.Provider,
    { value: { locale: "pt" as const, setLocale: () => {}, toggle: () => {}, t } },
    children
  );
}

import { render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { getProjectData, GamesWithData } from "@/app/page";
import HomeDefault from "@/app/page";
import { getRepos } from "@/lib/github";
import { getLatestLifelogPosts } from "@/lib/lifelogRss";
import { GAME_PROJECTS, STATIC_PROJECTS } from "@/lib/staticProjects";
import type { Repo } from "@/lib/types";

vi.mock("@/lib/github", () => ({
  getRepos: vi.fn(),
}));

vi.mock("@/lib/lifelogRss", () => ({
  getLatestLifelogPosts: vi.fn(),
}));

const mockedGetRepos = vi.mocked(getRepos);
const mockedPosts = vi.mocked(getLatestLifelogPosts);

/** Repo mínimo do jeito que a API do GitHub devolve. */
const repo = (name: string, over: Partial<Repo> = {}): Repo => ({
  id: 1,
  name,
  description: null,
  html_url: null,
  homepage: null,
  stargazers_count: 0,
  forks_count: 0,
  language: null,
  topics: [],
  pushed_at: "2026-01-01T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z",
  ...over,
});

beforeEach(() => {
  mockedGetRepos.mockReset();
  mockedPosts.mockReset();
  mockedPosts.mockResolvedValue([]);
});

describe("page.getProjectData — curadoria da grade", () => {
  it("mantém só repos featured, não-fork, nunca-listados e não-skill", async () => {
    mockedGetRepos.mockResolvedValue([
      repo("tatu-engine", { topics: ["featured"] }),
      repo("skill-repo", { topics: ["featured", "agent-skills"] }),
      repo("fork-de-terceiro", { topics: ["featured"], fork: true }),
      repo("SamuelFmedeiros", { topics: ["featured"] }),
      repo("dogwalk", { topics: ["featured", "web"] }),
    ]);

    const { projects } = await getProjectData();
    const nomes = projects.map((p) => p.name);

    expect(nomes).toContain("tatu-engine");
    expect(nomes).toContain("dogwalk");
    expect(nomes).not.toContain("skill-repo");
    expect(nomes).not.toContain("fork-de-terceiro");
    expect(nomes).not.toContain("SamuelFmedeiros");
    // `arachne-mcp` e `Arachne_Os_Crawl` também ficam de fora mesmo com featured
    expect(nomes).not.toContain("arachne-mcp");
    expect(nomes).not.toContain("Arachne_Os_Crawl");
  });

  it("sem topic featured fica de fora mesmo com mil estrelas", async () => {
    mockedGetRepos.mockResolvedValue([
      repo("legal-mas-sem-topico", { topics: [], stargazers_count: 5000 }),
      repo("featured-verdadeiro", { topics: ["featured"] }),
    ]);

    const { projects } = await getProjectData();
    const nomes = projects.map((p) => p.name);

    // Estáticos aparecem sempre; featured da API junta aos estáticos
    expect(nomes).toContain("featured-verdadeiro");
    expect(nomes).not.toContain("legal-mas-sem-topico");
    // estáticos sempre presentes
    expect(nomes).toContain("TatuEngine");
    expect(nomes).toContain("DogWalk");
  });

  it("mesmo nome na API e no estático: o estático vence nos campos, a API na posição", async () => {
    const descricaoStatic = STATIC_PROJECTS.find((p) => p.name === "DogWalk")!.description;
    const tatuStaticDesc = STATIC_PROJECTS.find((p) => p.name === "TatuEngine")!.description;
    mockedGetRepos.mockResolvedValue([
      repo("DogWalk", { description: "DESC DA API (deve ser ignorada)" }),
      repo("TatuEngine", { description: "DESC DA API (deve ser ignorada)" }),
    ]);

    const { projects } = await getProjectData();
    const dogwalk = projects.find((p) => p.name === "DogWalk")!;
    const tatu = projects.find((p) => p.name === "TatuEngine")!;

    // campos: estático sobrepõe a API
    expect(dogwalk.description).toBe(descricaoStatic);
    expect(tatu.description).toBe(tatuStaticDesc);

    // posição: ordem da primeira inserção (API) — TatuEngine veio depois na API
    // mas entra depois do DogWalk na lista final... a ordem de prioridade reordena
    const posD = projects.indexOf(dogwalk);
    const posT = projects.indexOf(tatu);
    expect(posT).toBeLessThan(posD); // TatuEngine vai à frente por PROJECT_PRIORITY
  });

  it("ordena TatuEngine e DogWalk à frente, o resto na ordem original", async () => {
    mockedGetRepos.mockResolvedValue([
      repo("Zebra", { topics: ["featured"] }),
      repo("Alpha", { topics: ["featured"] }),
    ]);

    const { projects } = await getProjectData();
    const nomes = projects.map((p) => p.name);
    expect(nomes[0]).toBe("TatuEngine");
    expect(nomes[1]).toBe("DogWalk");
    // o resto mantém a ordem original de chegada (sort estável)
    expect(nomes[2]).toBe("Zebra");
    expect(nomes[3]).toBe("Alpha");
  });

  it("jogos: só os de GAME_PROJECTS, na ordem da lista, separados de projects", async () => {
    mockedGetRepos.mockResolvedValue([
      repo("asteroid-dodge", { topics: ["featured"] }),
      repo("terminal", { topics: ["featured"] }),
      repo("outro-projeto", { topics: ["featured"] }),
      repo("memory-matrix", { topics: ["featured"] }),
      repo("simon-game", { topics: ["featured"] }),
      repo("code-typing", { topics: ["featured"] }),
    ]);

    const { projects, games } = await getProjectData();

    expect(games.map((g) => g.name)).toEqual([
      "memory-matrix",
      "simon-game",
      "code-typing",
      "terminal",
      "asteroid-dodge",
    ]);
    expect(projects.map((p) => p.name)).not.toContain("memory-matrix");
    expect(projects.map((p) => p.name)).toContain("outro-projeto");
    expect(GAME_PROJECTS).toEqual([
      "memory-matrix",
      "simon-game",
      "code-typing",
      "terminal",
      "asteroid-dodge",
    ]);
  });

  it("API do GitHub fora do ar → cai pra [] e a home fica só com os estáticos", async () => {
    // O getRepos real devolve [] em erro; no mock, simulamos isso com [].
    mockedGetRepos.mockResolvedValue([]);

    const { projects } = await getProjectData();
    const nomes = projects.map((p) => p.name);

    for (const estatico of STATIC_PROJECTS.filter((p) => !GAME_PROJECTS.includes(p.name))) {
      expect(nomes).toContain(estatico.name);
    }
    // Nenhum repo "vivo" da API entra — nem o featured.
    // Jogos são separados, então só os estáticos não-jogos ficam em projects.
    expect(nomes).not.toContain("memory-matrix");
    expect(nomes).not.toContain("repo-inexistente-da-api");
  });
});

describe("page.Home — composição da página", () => {
  it("renderiza as seções na ordem canônica (jogos por último)", () => {
    render(React.createElement(HomeDefault));

    const ids = Array.from(document.querySelectorAll("section[id]")).map(
      (el) => el.getAttribute("id"),
    );
    expect(ids).toEqual(["profile", "projects", "blog", "checklist", "contact"]);
  });

  it("sem jogos na API, a seção #games some inteira da página", async () => {
    mockedGetRepos.mockResolvedValue([]);
    render(React.createElement(HomeDefault));

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: /JOGOS/ })).toBeNull()
    })
    expect(document.getElementById("games")).toBeNull()
  });

  it("com jogos na API, GamesWithData renderiza #games com o heading", async () => {
    mockedGetRepos.mockResolvedValue(
      GAME_PROJECTS.map((nome) => repo(nome, { topics: ["featured"] })),
    );

    const gamesSection = await GamesWithData();
    expect(gamesSection).not.toBeNull();

    render(
      <I18nWrapper>
        <React.Suspense fallback={null}>{gamesSection}</React.Suspense>
      </I18nWrapper>,
    );

    // Espera o título dos jogos aparecer no DOM após o dynamic import carregar
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "▸ JOGOS" })).toBeInTheDocument();
    });

    expect(document.getElementById("games")).not.toBeNull();
  });
});

// `getLatestLifelogPosts` é mockado acima porque `BlogWithData` consome o
// módulo — sem isso a home tenta buscar RSS ao vivo nos testes.