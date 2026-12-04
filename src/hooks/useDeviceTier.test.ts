// Contrato do useDeviceTier (rodada 2 do loop, 04/12/2026).
// O hook decide quantas partículas o BlackHoleVortex desenha (96 / 180 / 300).
// Errar pra cima em mobile = animação engasgar; errar pra baixo em desktop =
// efeito pobre. Sem teste, qualquer mudança na regra passa silenciosa.
import { describe, it, expect, afterEach, vi } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { renderHook } from "@testing-library/react";
import { useDeviceTier } from "./useDeviceTier";

const UA_DESKTOP = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function stubNavegador(opts: { cpus?: number; ua?: string }) {
  Object.defineProperty(window.navigator, "hardwareConcurrency", {
    value: opts.cpus,
    configurable: true,
  });
  Object.defineProperty(window.navigator, "userAgent", {
    value: opts.ua ?? UA_DESKTOP,
    configurable: true,
  });
}

function tierAtual() {
  return renderHook(() => useDeviceTier()).result.current;
}

afterEach(() => {
  vi.unstubAllGlobals();
  stubNavegador({ cpus: 8, ua: UA_DESKTOP });
});

describe("useDeviceTier — desktop", () => {
  it("muita CPU é high (300 partículas)", () => {
    stubNavegador({ cpus: 12 });
    expect(tierAtual()).toBe("high");
  });

  it("7 CPUs já é high", () => {
    stubNavegador({ cpus: 7 });
    expect(tierAtual()).toBe("high");
  });

  it("CPU intermediária (5 e 6) é mid (180 partículas)", () => {
    for (const cpus of [5, 6]) {
      stubNavegador({ cpus });
      expect(tierAtual(), `cpus=${cpus}`).toBe("mid");
    }
  });

  it("CPU fraca (até 4) é low (96 partículas)", () => {
    for (const cpus of [1, 2, 4]) {
      stubNavegador({ cpus });
      expect(tierAtual(), `cpus=${cpus}`).toBe("low");
    }
  });

  it("hardwareConcurrency ausente cai no padrão 4 -> low", () => {
    stubNavegador({ cpus: undefined });
    expect(tierAtual()).toBe("low");
  });

  it("hardwareConcurrency 0 (valor inválido) cai no padrão 4 -> low", () => {
    stubNavegador({ cpus: 0 });
    expect(tierAtual()).toBe("low");
  });
});

describe("useDeviceTier — mobile", () => {
  // A restrição em mobile é GPU/thermal, não contador de núcleo: 8 núcleos de
  // phone não aguentam 300 partículas.
  it("mobile é low mesmo com muitas CPUs", () => {
    for (const cpus of [8, 12, 16]) {
      stubNavegador({ cpus, ua: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36" });
      expect(tierAtual(), `android cpus=${cpus}`).toBe("low");
    }
  });

  it("reconhece os UAs móveis reais", () => {
    const UAS_MOBILE = [
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (iPod touch; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
      "Mozilla/5.0 (Mobile; rv:121.0) Gecko/121.0 Firefox/121.0",
      "Mozilla/5.0 (Linux; Android 10; SM-G975F) AppleWebKit/537.36 Mobi",
    ];
    for (const ua of UAS_MOBILE) {
      stubNavegador({ cpus: 12, ua });
      expect(tierAtual(), ua).toBe("low");
    }
  });

  // Mecanismo real, worth pinning: o regex é /Mobi|Android/i e a UA do iOS
  // contém "Mobile/15E148" — "Mobi" casa como SUBSTRING de "Mobile". Foi assim
  // que um regex aparentemente incompleto continuou pegando iPhone (medido
  // 04/12/2026: regex antigo + UA real do iPhone devolve "low").
  it("pega iOS pela substring Mobi dentro de Mobile/", () => {
    stubNavegador({ cpus: 12, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
    expect(/Mobi|Android/i.test(navigator.userAgent)).toBe(true);
    expect(tierAtual()).toBe("low");
  });

  // Contrato honesto: UA sem Mobi e sem Android (tablet em desktop mode, desktop
  // comum) cai na classificação por CPU. Não é bug — é a regra declarada.
  it("UA sem Mobi/Android é classificada só pela CPU", () => {
    stubNavegador({ cpus: 8, ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15" });
    expect(tierAtual()).toBe("high");
    stubNavegador({ cpus: 3, ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15" });
    expect(tierAtual()).toBe("low");
  });
});

describe("useDeviceTier — SSR e estabilidade", () => {
  it("SSR (sem window) devolve high e não quebra a renderização", () => {
    // renderToString roda o componente com window stubado: o guard do hook é
    // atingido de verdade (renderHook exige window, então não serve aqui).
    function Probe() {
      return createElement("span", null, useDeviceTier());
    }
    vi.stubGlobal("window", undefined);
    expect(renderToString(createElement(Probe))).toBe("<span>high</span>");
    vi.unstubAllGlobals();
  });

  it("valor estável entre re-renders (useMemo não recalcula)", () => {
    stubNavegador({ cpus: 6 });
    const { result, rerender } = renderHook(() => useDeviceTier());
    const primeiro = result.current;
    rerender();
    rerender();
    expect(result.current).toBe(primeiro);
    expect(primeiro).toBe("mid");
  });
});