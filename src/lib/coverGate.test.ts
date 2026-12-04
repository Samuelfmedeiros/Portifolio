// ... existing imports ...
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
// ... other imports ...
import path from "node:path";
import {
  parseStaticProjects,
  effectiveProjects,
  validateProjects,
  parseLiveCards,
  publicPath,
  MIN_BYTES,
  liveViolations,
  isCuradoRepo,
  separarCurados,
  parseGithubAliases,
} from "../../scripts/check-project-covers.mjs";

// Mock global fetch for live mode tests
global.fetch = vi.fn();

const ROOT = process.cwd();
const STATIC_SRC = readFileSync(path.join(ROOT, "src/lib/staticProjects.ts"), "utf8");
const ONLY_FALLBACK = { readSize: () => 99999 };

describe("check-project-covers — parser de STATIC_PROJECTS", () => {
  it("extrai nome, capa e video de cada projeto real", () => {
    const projects = parseStaticProjects(STATIC_SRC);
    expect(projects.length).toBeGreaterThanOrEqual(10);
    const names = projects.map((p) => p.name);
    for (const expected of ["DogWalk", "Arachne", "Portifolio", "lifelog", "storydesk"]) {
      expect(names).toContain(expected);
    }
    const dogwalk = projects.find((p) => p.name === "DogWalk");
    expect(dogwalk.imageUrl).toBe("/projects/seu.pet.webp");
    expect(dogwalk.videoUrl).toBe("/projects/seu-pet-scroll.mp4");
  });

  it("nao confunde o videoUrl de um projeto com a capa do seguinte", () => {
    const arachne = parseStaticProjects(STATIC_SRC).find((p) => p.name === "Arachne");
    expect(arachne.imageUrl).toBe("/projects/arachne.webp");
    expect(arachne.videoUrl).toBe("");
  });

  it("publicPath converte URL publica em caminho no repo", () => {
    expect(publicPath("/projects/x.webp")).toBe(path.join("public", "projects", "x.webp"));
    expect(publicPath("projects/x.webp")).toBe(path.join("public", "projects", "x.webp"));
  });
});

describe("check-project-covers — BLOQUEIA defeito nos arquivos deste commit", () => {
  it("acusa projeto de STATIC_PROJECTS sem imageUrl", () => {
    const projects = effectiveProjects({
      staticProjects: [{ name: "roger-mlops", imageUrl: "", videoUrl: "", source: "static" }],
    });
    const { blocking } = validateProjects(projects, ONLY_FALLBACK);
    expect(blocking).toHaveLength(1);
    expect(blocking[0].reason).toContain("sem imageUrl");
  });

  it("acusa capa referenciada mas ausente no repo", () => {
    const projects = [{ name: "fantasma", imageUrl: "/projects/fantasma.webp", videoUrl: "", source: "static" }];
    const { blocking } = validateProjects(projects, { readSize: () => null });
    expect(blocking[0].reason).toContain("ausente no repo");
  });

  it("acusa capa pequena demais (placeholder / arquivo truncado)", () => {
    const projects = [{ name: "toc", imageUrl: "/projects/toc.webp", videoUrl: "", source: "static" }];
    const { blocking } = validateProjects(projects, { readSize: () => MIN_BYTES - 1 });
    expect(blocking[0].reason).toContain("B (<");
  });

  it("acusa imageUrl que nao e imagem", () => {
    const projects = [{ name: "pdf", imageUrl: "/projects/doc.pdf", videoUrl: "", source: "static" }];
    const { blocking } = validateProjects(projects, ONLY_FALLBACK);
    expect(blocking[0].reason).toContain("nao e imagem");
  });

  it("acusa video ausente e video em formato inesperado", () => {
    const ausente = validateProjects(
      [{ name: "v", imageUrl: "/projects/a.webp", videoUrl: "/projects/v.mp4", source: "static" }],
      { readSize: (p) => (p.endsWith(".mp4") ? null : 99999) }
    );
    expect(ausente.blocking[0].reason).toContain("video ausente");

    const formato = validateProjects(
      [{ name: "v", imageUrl: "/projects/a.webp", videoUrl: "/projects/v.mkv", source: "static" }],
      ONLY_FALLBACK
    );
    expect(formato.blocking[0].reason).toContain("formato inesperado");

    const pequeno = validateProjects(
      [{ name: "v", imageUrl: "/projects/a.webp", videoUrl: "/projects/v.mp4", source: "static" }],
      { readSize: (p) => (p.endsWith(".mp4") ? MIN_BYTES - 1 : 99999) }
    );
    expect(pequeno.blocking[0].reason).toContain("video de");
  });
});

describe("check-project-covers — NAO BLOQUEIA projeto novo (fora deste commit)", () => {
  it("repo que so existe na API sem capa vira sinal, nao bloqueio", () => {
    const projects = effectiveProjects({
      staticProjects: [{ name: "Arachne", imageUrl: "/projects/arachne.webp", videoUrl: "", source: "static" }],
      githubRepos: ["Arachne", "projeto-novo-sem-capa"],
    });
    const { blocking, advisory } = validateProjects(projects, ONLY_FALLBACK);
    expect(blocking).toEqual([]);
    expect(advisory.map((a) => a.name)).toEqual(["projeto-novo-sem-capa"]);
  });

  it("mas o MESMO projeto vira bloqueio se a entrada static ficou sem capa", () => {
    const projects = effectiveProjects({
      staticProjects: [{ name: "projeto-novo-sem-capa", imageUrl: "", videoUrl: "", source: "static" }],
      githubRepos: ["projeto-novo-sem-capa"],
    });
    const { blocking, advisory } = validateProjects(projects, ONLY_FALLBACK);
    expect(advisory).toEqual([]);
    expect(blocking.map((v) => v.name)).toEqual(["projeto-novo-sem-capa"]);
  });

  it("static tem precedencia sobre a API (como no merge da home)", () => {
    const projects = effectiveProjects({
      staticProjects: [{ name: "Arachne", imageUrl: "/projects/arachne.webp", videoUrl: "", source: "static" }],
      githubRepos: ["Arachne"],
    });
    expect(projects).toHaveLength(1);
    expect(projects[0].imageUrl).toBe("/projects/arachne.webp");
  });
});

describe("check-project-covers — sinal do HTML de producao (modo --live)", () => {
  it("detecta card no fallback e as capas referenciadas", () => {
    const html = `<div><svg data-testid="cover-fallback" data-cover-name="roger-mlops"></svg></div>
      <img src="/projects/arachne.webp" alt="Arachne">`;
    const { fallback, covers } = parseLiveCards(html);
    expect(fallback).toEqual(["roger-mlops"]);
    expect(covers).toEqual(["/projects/arachne.webp"]);
  });

  it("nao lista imagem fora de /projects/ como capa do hangar", () => {
    const html = `<img src="/avatar.png"><img src="/projects/storydesk.webp">`;
    expect(parseLiveCards(html).covers).toEqual(["/projects/storydesk.webp"]);
  });

  it("deduplica nome de fallback repetido no HTML", () => {
    const html = `<svg data-cover-name="x"></svg><svg data-cover-name="x"></svg><svg data-cover-name="y"></svg>`;
    expect(parseLiveCards(html).fallback).toEqual(["x", "y"]);
  });

  it("retorna arrays vazios para HTML sem cards", () => {
    const { fallback, covers } = parseLiveCards("<html></html>");
    expect(fallback).toEqual([]);
    expect(covers).toEqual([]);
  });
});

describe("check-project-covers — integration paths", () => {
  it("valida o fluxo de projects -> validateProjects corretamente", () => {
    const staticProj = [{ name: "T1", imageUrl: "/projects/t1.webp", videoUrl: "", source: "static" }];
    const githubRepos = ["T2"];
    const projects = effectiveProjects({ staticProjects: staticProj, githubRepos });
    
    expect(projects).toHaveLength(2);
    const { blocking, advisory } = validateProjects(projects, { 
      readSize: (p) => p.includes("t1.webp") ? 10000 : null 
    });
    
    expect(blocking).toEqual([]);
    expect(advisory[0].name).toBe("T2");
  });
});

describe("check-project-covers — controle positivo (estado real do repo)", () => {
  it("todo projeto de STATIC_PROJECTS tem capa real em public/", () => {
    const projects = parseStaticProjects(STATIC_SRC);
    const { blocking, checked } = validateProjects(projects, {
      publicDir: path.join(ROOT, "public"),
    });
    expect(checked).toBe(projects.length);
    expect(blocking).toEqual([]);
  });
});

describe("check-project-covers — branches de validateProjects", () => {
  it("aceita extensão de imagem em maiúsculas", () => {
    const projects = [{ name: "up", imageUrl: "/projects/up.WEBP", videoUrl: "", source: "static" }];
    const { blocking } = validateProjects(projects, { readSize: () => 10000 });
    expect(blocking).toEqual([]);
  });

  it("aceita extensão de vídeo em maiúsculas", () => {
    const projects = [{ name: "v", imageUrl: "/projects/a.webp", videoUrl: "/projects/v.MP4", source: "static" }];
    const { blocking } = validateProjects(projects, { readSize: () => 10000 });
    expect(blocking).toEqual([]);
  });

  it("não bloqueia quando tamanho é exatamente MIN_BYTES", () => {
    const projects = [{ name: "min", imageUrl: "/projects/min.webp", videoUrl: "", source: "static" }];
    const { blocking } = validateProjects(projects, { readSize: () => MIN_BYTES });
    expect(blocking).toEqual([]);
  });

  it("não bloqueia imagem válida sem video", () => {
    const projects = [{ name: "novid", imageUrl: "/projects/n.webp", videoUrl: "", source: "static" }];
    const { blocking } = validateProjects(projects, { readSize: () => 10000 });
    expect(blocking).toEqual([]);
  });
});

describe("check-project-covers — curadoria (paridade com page.tsx/projectCuration.ts)", () => {
  it("so passa repo com topic featured, sem fork e sem alias", () => {
    const aliases = ["roger-Test-Loops-mlops"];
    expect(isCuradoRepo({ name: "novo", fork: false, topics: ["featured"] }, aliases)).toBe(true);
    expect(isCuradoRepo({ name: "novo", fork: true, topics: ["featured"] }, aliases)).toBe(false);
    expect(isCuradoRepo({ name: "novo", fork: false, topics: ["outro"] }, aliases)).toBe(false);
    expect(isCuradoRepo({ name: "novo", fork: false, topics: [] }, aliases)).toBe(false);
    expect(isCuradoRepo({ name: "novo", fork: false, topics: ["featured", "agent-skills"] }, aliases)).toBe(false);
    expect(isCuradoRepo({ name: "roger-Test-Loops-mlops", fork: false, topics: ["featured"] }, aliases)).toBe(false);
    expect(isCuradoRepo({ name: "arachne-mcp", fork: false, topics: ["featured"] }, aliases)).toBe(false);
  });

  it("separa curados de nao curados e mantem compat com entrada em string", () => {
    const repos = [
      { name: "curado", fork: false, topics: ["featured"] },
      { name: "fork", fork: true, topics: ["featured"] },
      { name: "sem-topic", fork: false, topics: [] },
    ];
    const { curados, naoCurados } = separarCurados(repos, []);
    expect(curados).toEqual(["curado"]);
    expect(naoCurados).toEqual(["fork", "sem-topic"]);
    // legado: chamada antiga passa string (sem topic/fork) e nao regride
    expect(separarCurados(["Arachne"]).curados).toEqual(["Arachne"]);
  });

  it("le GITHUB_ALIASES do staticProjects real", () => {
    const aliases = parseGithubAliases(STATIC_SRC);
    expect(aliases).toContain("roger-Test-Loops-mlops");
  });

  it("repo sem curadoria NAO gera SEM_COBERTURA — card que nao existe na home", () => {
    // defeito medido em producao 04/12/2026: gate listava os 12 repos publicos
    // da API como cards e apontava 4 sem capa; page.tsx filtra por curadoria e
    // a home renderiza 11 cards, todos com capa. Sinal inventado.
    const repos = [
      { name: "sem-topic", fork: false, topics: [] },
      { name: "fork-como", fork: true, topics: ["featured"] },
    ];
    const projects = effectiveProjects({
      staticProjects: [{ name: "Arachne", imageUrl: "/projects/arachne.webp", videoUrl: "", source: "static" }],
      githubRepos: repos,
    });
    expect(projects.map((p) => p.name)).toEqual(["Arachne"]);
    const { blocking, advisory } = validateProjects(projects, ONLY_FALLBACK);
    expect(blocking).toEqual([]);
    expect(advisory).toEqual([]);
  });

  it("repo CURADO sem capa continua sendo sinal (advisory, nao bloqueio)", () => {
    const projects = effectiveProjects({
      staticProjects: [],
      githubRepos: [{ name: "promovido-sem-capa", fork: false, topics: ["featured"] }],
    });
    const { advisory } = validateProjects(projects, ONLY_FALLBACK);
    expect(advisory.map((a) => a.name)).toEqual(["promovido-sem-capa"]);
  });
});

describe("check-project-covers — live mode", () => {
  it("liveViolations throws on non-ok home", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    await expect(liveViolations("http://example.com")).rejects.toThrow("home respondeu 500");
  });

  it("liveViolations retorna advisory para fallback e sem blocking para capas validas", async () => {
    const html = `<svg data-cover-name="x"></svg><img src="/projects/a.webp">`;
    const imageResp = {
      ok: true,
      headers: { get: () => "image/webp" },
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(20000)),
    };
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(html) })
      .mockResolvedValue(imageResp);
    const result = await liveViolations("http://example.com");
    expect(result.advisory).toHaveLength(1);
    expect(result.advisory[0].name).toBe("x");
    expect(result.blocking).toEqual([]);
    expect(result.checked).toBeGreaterThan(0);
  });
});