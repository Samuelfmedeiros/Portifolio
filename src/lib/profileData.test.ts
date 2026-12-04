// Contrato dos dados bilíngues do perfil (rodada 2 do loop, 04/12/2026).
// Regra: PT e EN têm que espelhar a MESMA estrutura — mesma ordem, mesmo
// tamanho, mesmos campos preenchidos. Paridade quebrada = card/página pelada
// ou truncada em um dos idiomas, e o build não reclama.
import { describe, it, expect } from "vitest";
import {
  getAbout,
  getTimeline,
  getSkills,
  getProjectI18n,
  type Locale,
  type ProjectI18n,
} from "./profileData";

const LOCALES: Locale[] = ["pt", "en"];

describe("getTimeline — contrato bilíngue", () => {
  it("devolve a mesma quantidade de itens nos dois idiomas", () => {
    expect(getTimeline("pt")).toHaveLength(getTimeline("en").length);
  });

  it("espelha type e skillsUsed posição por posição", () => {
    const pt = getTimeline("pt");
    const en = getTimeline("en");
    for (let i = 0; i < pt.length; i++) {
      expect(en[i].type, `item ${i} mudou de type entre PT e EN`).toBe(pt[i].type);
      expect(en[i].skillsUsed.length, `item ${i} com skillsUsed de tamanho diferente`).toBe(
        pt[i].skillsUsed.length,
      );
      expect(en[i].tags.length, `item ${i} com tags de tamanho diferente`).toBe(pt[i].tags.length);
    }
  });

  // period é traduzido ("2025 — Atual" vira "2025 — Present"), então não dá pra
  // comparar cru. Compara o ANO: se um lado ganhar/perder um ano, o currículo
  // mente em um dos idiomas e ninguém vê no build.
  const PERIODO_PT_PARA_EN: Record<string, string> = {
    Atual: "Present",
    "Em Andamento": "In Progress",
  };
  const normalizarPeriodo = (p: string) =>
    Object.entries(PERIODO_PT_PARA_EN).reduce((acc, [pt, en]) => acc.replace(pt, en), p);

  it("mantém as mesmas faixas de ano nos dois idiomas", () => {
    const pt = getTimeline("pt");
    const en = getTimeline("en");
    for (let i = 0; i < pt.length; i++) {
      expect(normalizarPeriodo(pt[i].period), `item ${i} com period divergente`).toBe(en[i].period);
    }
  });

  it("traduz title e description — o idioma realmente troca", () => {
    const pt = getTimeline("pt");
    const en = getTimeline("en");
    for (let i = 0; i < pt.length; i++) {
      expect(en[i].title, `item ${i} com title PT=EN`).not.toBe(pt[i].title);
      expect(en[i].description, `item ${i} com description PT=EN`).not.toBe(pt[i].description);
    }
  });

  it("não tem campo vazio em nenhum idioma", () => {
    for (const locale of LOCALES) {
      for (const [i, item] of getTimeline(locale).entries()) {
        for (const field of ["period", "title", "company", "description"] as const) {
          expect(item[field].trim(), `${locale}[${i}].${field} vazio`).not.toBe("");
        }
        expect(item.tags.length, `${locale}[${i}] sem tags`).toBeGreaterThan(0);
        expect(item.skillsUsed.length, `${locale}[${i}] sem skillsUsed`).toBeGreaterThan(0);
        for (const tag of item.tags) {
          expect(tag.trim(), `${locale}[${i}] com tag vazia`).not.toBe("");
        }
      }
    }
  });

  it("mantém a pós-graduação em andamento como educação", () => {
    const pos = getTimeline("pt").find((t) => t.period === "Em Andamento");
    expect(pos, "entrada 'Em Andamento' sumiu da timeline PT").toBeTruthy();
    expect(pos!.type).toBe("education");
    expect(pos!.title).toContain("Pós-graduação");
    expect(pos!.company).toBe("IESB");
  });
});

describe("getSkills — contrato bilíngue", () => {
  // Nome de skill é posicional: o card liga o nível pelo índice. A única
  // exceção documentada é a skill de LLM local, que de fato se traduz.
  const NOME_PT_PARA_EN: Record<string, string> = { "LLMs Locais": "Local LLMs" };

  it("espelha itens, categorias e levelKey posição por posição", () => {
    const pt = getSkills("pt");
    const en = getSkills("en");
    expect(pt.items.length).toBe(en.items.length);
    expect(pt.items.length).toBeGreaterThan(10);
    for (let i = 0; i < pt.items.length; i++) {
      const nomeEnEsperado = NOME_PT_PARA_EN[pt.items[i].name] ?? pt.items[i].name;
      expect(en.items[i].name, `skill ${i} mudou de posição/nome`).toBe(nomeEnEsperado);
      expect(en.items[i].category, `skill ${i} trocou de categoria`).toBe(pt.items[i].category);
      expect(en.items[i].levelKey, `skill ${i} trocou de levelKey`).toBe(pt.items[i].levelKey);
    }
  });

  it("não carrega mapa de nome morto (toda entrada ainda bate)", () => {
    const pt = getSkills("pt").items;
    const en = getSkills("en").items;
    for (const [ptNome, enNome] of Object.entries(NOME_PT_PARA_EN)) {
      const i = pt.findIndex((s) => s.name === ptNome);
      expect(i, `${ptNome} não existe mais em SKILLS_PT`).toBeGreaterThanOrEqual(0);
      expect(en[i].name, `${ptNome} não traduz mais, saia do mapa`).toBe(enNome);
    }
  });

  it("level bate com levelKey e existe no dicionário de níveis", () => {
    for (const locale of LOCALES) {
      const { items, levels } = getSkills(locale);
      for (const item of items) {
        expect(item.level, `${item.name}: level !== levelKey`).toBe(item.levelKey);
        expect(levels[item.levelKey], `${locale}: nível '${item.levelKey}' sem label`).toBeTruthy();
      }
    }
  });

  it("traduz o rótulo do nível no idioma certo", () => {
    expect(getSkills("pt").levels.advanced).toBe("Avançado");
    expect(getSkills("en").levels.advanced).toBe("Advanced");
    expect(getSkills("pt").levels.proficient).toBe("Proficiente");
    expect(getSkills("en").levels.proficient).toBe("Proficient");
  });

  it("traduz o nome da skill de LLM local", () => {
    const pt = getSkills("pt").items;
    const en = getSkills("en").items;
    expect(pt.find((s) => s.name.includes("LLMs"))!.name).toBe("LLMs Locais");
    expect(en.find((s) => s.name.includes("LLMs"))!.name).toBe("Local LLMs");
  });

  // Descrição idêntica em PT e EN só é correta quando o texto é lista de nome
  // próprio (tecnologia não se traduz). Fora dessa allowlist, descrição igual é
  // i18n regredindo — e ninguém vê no build.
  const SKILLS_SO_TOKEN_TECNICO = ["Next.js", "LLMs Locais", "ML Frameworks"];

  it("só deixa descrição PT=EN nas skills de nome próprio (allowlist versionada)", () => {
    const pt = getSkills("pt").items;
    const en = getSkills("en").items;
    const iguais = pt.filter((item, i) => en[i].description === item.description).map((s) => s.name);
    for (const nome of iguais) {
      expect(SKILLS_SO_TOKEN_TECNICO, `${nome}: descrição PT=EN fora da allowlist`).toContain(nome);
    }
  });

  it("não carrega allowlist morta (toda entrada ainda existe e ainda é igual)", () => {
    const pt = getSkills("pt").items;
    const en = getSkills("en").items;
    for (const nome of SKILLS_SO_TOKEN_TECNICO) {
      const i = pt.findIndex((s) => s.name === nome);
      expect(i, `${nome} não existe mais em SKILLS_PT`).toBeGreaterThanOrEqual(0);
      expect(en[i].description, `${nome} vir traduziível, saia da allowlist`).toBe(pt[i].description);
    }
  });

  it("usa as mesmas categorias nos dois idiomas", () => {
    const cats = (l: Locale) =>
      [...new Set(getSkills(l).items.map((s) => s.category))].sort();
    expect(cats("en")).toEqual(cats("pt"));
  });
});

describe("getProjectI18n — contrato bilíngue", () => {
  const NOMES = [
    "DogWalk",
    "Arachne",
    "Portifolio",
    "lifelog",
    "roger-mlops",
    "roger-loop",
    "TatuEngine",
    "Focinho",
    "Skills Shop",
    "SafMarket",
  ];

  it("tem exatamente os mesmos projetos em PT e EN (paridade de chaves)", () => {
    const pt = NOMES.filter((n) => getProjectI18n("pt", n));
    const en = NOMES.filter((n) => getProjectI18n("en", n));
    expect(pt.sort()).toEqual(en.sort());
    expect(pt.length).toBe(NOMES.length);
  });

  it("todo projeto tem descrição e tópicos nos dois idiomas", () => {
    for (const nome of NOMES) {
      for (const locale of LOCALES) {
        const entry: ProjectI18n | null = getProjectI18n(locale, nome);
        expect(entry, `${nome} sem descrição em ${locale}`).toBeTruthy();
        expect(entry!.description.trim().length, `${nome} descrição curta em ${locale}`).toBeGreaterThan(30);
        expect(entry!.topics.length, `${nome} sem tópicos em ${locale}`).toBeGreaterThan(0);
        for (const topic of entry!.topics) {
          expect(topic.trim(), `${nome} com tópico vazio em ${locale}`).not.toBe("");
        }
      }
    }
  });

  it("traduz a descrição — o idioma realmente troca", () => {
    for (const nome of NOMES) {
      const pt = getProjectI18n("pt", nome)!;
      const en = getProjectI18n("en", nome)!;
      expect(en.description, `${nome} com descrição PT=EN`).not.toBe(pt.description);
    }
  });

  it("devolve null para projeto inexistente", () => {
    expect(getProjectI18n("pt", "Projeto Que Não Existe")).toBeNull();
    expect(getProjectI18n("en", "Projeto Que Não Existe")).toBeNull();
  });

  it("é sensível a maiúsculas (card só casa com o nome exato)", () => {
    expect(getProjectI18n("pt", "arachne")).toBeNull();
    expect(getProjectI18n("pt", "ARACHNE")).toBeNull();
    expect(getProjectI18n("pt", "Arachne")).toBeTruthy();
  });

  it("cai no PT quando o locale não é 'en'", () => {
    const pt = getProjectI18n("pt", "Arachne")!;
    expect(getProjectI18n("fr" as Locale, "Arachne")!.description).toBe(pt.description);
  });
});

describe("getAbout — contrato bilíngue", () => {
  it("espelha title, role e parágrafos nos dois idiomas", () => {
    const pt = getAbout("pt");
    const en = getAbout("en");
    expect(pt.paragraphs.length).toBe(en.paragraphs.length);
    expect(pt.paragraphs.length).toBeGreaterThan(2);
    for (const [i, p] of pt.paragraphs.entries()) {
      expect(en.paragraphs[i].trim().length, `parágrafo ${i} curto em EN`).toBeGreaterThan(80);
      expect(p.trim().length, `parágrafo ${i} curto em PT`).toBeGreaterThan(80);
      expect(en.paragraphs[i], `parágrafo ${i} PT=EN`).not.toBe(p);
    }
  });

  it("marca o nome em negrito no HTML dos dois idiomas", () => {
    for (const locale of LOCALES) {
      const about = getAbout(locale);
      expect(about.paragraphs[0]).toContain("<strong>Samuel Medeiros</strong>");
      expect(about.paragraphs[0]).toContain("</strong>");
    }
  });

  it("usa título e cargo no idioma certo", () => {
    expect(getAbout("pt").title).toBe("Sobre Samuel Medeiros");
    expect(getAbout("en").title).toBe("About Samuel Medeiros");
    expect(getAbout("pt").role).toContain("Analista de Dados");
    expect(getAbout("en").role).toContain("Data Analyst");
  });

  it("cai no PT quando o locale não é 'en'", () => {
    expect(getAbout("es" as Locale).title).toBe(getAbout("pt").title);
  });
});