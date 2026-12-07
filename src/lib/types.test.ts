import { describe, it, expect, vi, afterEach } from "vitest";

/**
 * Contrato de SITE_URL (types.ts):
 * - DEFAULT: "https://portifolio.seu.pet"
 * - Remove trailing slash da env se houver
 * - Fallback para DEFAULT quando env nao setada ou vazia
 */

const ENV_KEY = "NEXT_PUBLIC_SITE_URL";
const DEFAULT_URL = "https://portifolio.seu.pet";

async function getSiteUrl(): Promise<string> {
  const mod = await import("./types");
  return mod.SITE_URL;
}

afterEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
});

describe("SITE_URL", () => {
  it("usa o DEFAULT quando a env nao esta setada", async () => {
    vi.stubEnv(ENV_KEY, undefined);
    expect(await getSiteUrl()).toBe(DEFAULT_URL);
  });

  it("usa o DEFAULT quando a env e string vazia", async () => {
    vi.stubEnv(ENV_KEY, "");
    expect(await getSiteUrl()).toBe(DEFAULT_URL);
  });

  it("remove trailing slash do valor da env", async () => {
    vi.stubEnv(ENV_KEY, "https://custom.domain/");
    expect(await getSiteUrl()).toBe("https://custom.domain");
  });

  it("nao remove nada quando nao ha trailing slash", async () => {
    vi.stubEnv(ENV_KEY, "https://custom.domain");
    expect(await getSiteUrl()).toBe("https://custom.domain");
  });

  it("remove apenas o ultimo slash (regex so casa um)", async () => {
    vi.stubEnv(ENV_KEY, "https://custom.domain///");
    expect(await getSiteUrl()).toBe("https://custom.domain//");
  });

  it("preserva path se houver (so tira slash final)", async () => {
    vi.stubEnv(ENV_KEY, "https://custom.domain/subpath/");
    expect(await getSiteUrl()).toBe("https://custom.domain/subpath");
  });
});