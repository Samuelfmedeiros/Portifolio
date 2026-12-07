// Contrato do SITE_URL (rodada 7 do loop, 07/12/2026).
// O SITE_URL define o host canonico do portfolio. Sem env usa o default
// https://portifolio.seu.pet. Com env, remove trailing slash. O perigo:
// env com trailing slash gera URLs duplicadas no sitemap/robots/canonical.
// Env vazia nao deve quebrar (cai no default).
import { describe, it, expect, afterEach, vi, beforeEach } from "vitest";

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const SITE_URL_ENV = "NEXT_PUBLIC_SITE_URL";

describe("SITE_URL — host canonico do portfolio", () => {
  it("usa default quando env nao esta definida", async () => {
    vi.stubEnv(SITE_URL_ENV, undefined);
    // Re-import para pegar o valor apos stubEnv
    const { SITE_URL } = await import("./types");
    expect(SITE_URL).toBe("https://portifolio.seu.pet");
  });

  it("usa valor da env quando definida", async () => {
    vi.stubEnv(SITE_URL_ENV, "https://meu-dominio.com");
    const { SITE_URL } = await import("./types");
    expect(SITE_URL).toBe("https://meu-dominio.com");
  });

  it("remove trailing slash da env", async () => {
    vi.stubEnv(SITE_URL_ENV, "https://meu-dominio.com/");
    const { SITE_URL } = await import("./types");
    expect(SITE_URL).toBe("https://meu-dominio.com");
  });

  it("remove multiplos trailing slashes da env", async () => {
    vi.stubEnv(SITE_URL_ENV, "https://meu-dominio.com///");
    const { SITE_URL } = await import("./types");
    expect(SITE_URL).toBe("https://meu-dominio.com");
  });

  it("env vazia cai no default (string vazia e falsy)", async () => {
    vi.stubEnv(SITE_URL_ENV, "");
    const { SITE_URL } = await import("./types");
    expect(SITE_URL).toBe("https://portifolio.seu.pet");
  });

  it("env so com espacos cai no default", async () => {
    vi.stubEnv(SITE_URL_ENV, "   ");
    const { SITE_URL } = await import("./types");
    expect(SITE_URL).toBe("https://portifolio.seu.pet");
  });

  it("preserva path se houver (ex: preview deploy)", async () => {
    vi.stubEnv(SITE_URL_ENV, "https://preview.vercel.app/portfolio");
    const { SITE_URL } = await import("./types");
    expect(SITE_URL).toBe("https://preview.vercel.app/portfolio");
  });

  it("remove trailing slash mas preserva path", async () => {
    vi.stubEnv(SITE_URL_ENV, "https://preview.vercel.app/portfolio/");
    const { SITE_URL } = await import("./types");
    expect(SITE_URL).toBe("https://preview.vercel.app/portfolio");
  });
});

// Testes de tipos (compile-time) - estes sao verificados pelo TypeScript
// mas documentamos o contrato aqui como testes que nao quebram em runtime
describe("Types — contratos de interface (documentacao viva)", () => {
  it("Repo interface tem campos obrigatorios", () => {
    const repo: import("./types").Repo = {
      id: 1,
      name: "test",
      description: null,
      html_url: "https://github.com/test",
      homepage: null,
      stargazers_count: 0,
      forks_count: 0,
      language: "TypeScript",
      topics: ["test"],
      pushed_at: "2024-01-01T00:00:00Z",
      created_at: "2024-01-01T00:00:00Z",
    };
    expect(repo.id).toBe(1);
    expect(repo.name).toBe("test");
  });

  it("Command interface tem cmd e output", () => {
    const cmd: import("./types").Command = {
      cmd: "help",
      output: "Available commands...",
    };
    expect(cmd.cmd).toBe("help");
    expect(cmd.output).toBe("Available commands...");
  });

  it("Message interface tem campos do Supabase", () => {
    const msg: import("./types").Message = {
      id: 1,
      created_at: "2024-01-01T00:00:00Z",
      name: "Test",
      email: "test@test.com",
      content: "Hello",
    };
    expect(msg.id).toBe(1);
    expect(msg.email).toBe("test@test.com");
  });

  it("PageView interface tem campos de analytics", () => {
    const pv: import("./types").PageView = {
      id: 1,
      page_path: "/",
      view_count: 100,
      last_access: "2024-01-01T00:00:00Z",
    };
    expect(pv.view_count).toBe(100);
  });

  it("Star interface tem campos de particula", () => {
    const star: import("./types").Star = {
      x: 100,
      y: 200,
      size: 2,
      opacity: 0.5,
      speed: 0.1,
    };
    expect(star.x).toBe(100);
    expect(star.opacity).toBe(0.5);
  });

  it("Theme type aceita apenas dark ou light", () => {
    const dark: import("./types").Theme = "dark";
    const light: import("./types").Theme = "light";
    expect(["dark", "light"]).toContain(dark);
    expect(["dark", "light"]).toContain(light);
  });

  it("Widget type aceita clock, calculator, game ou null", () => {
    const widgets: import("./types").Widget[] = ["clock", "calculator", "game", null];
    expect(widgets).toHaveLength(4);
  });

  it("FormStatus type aceita idle, sending, sent, error", () => {
    const statuses: import("./types").FormStatus[] = ["idle", "sending", "sent", "error"];
    expect(statuses).toHaveLength(4);
  });
});