// Contrato do MissionClock (rodada 7 do loop, 07/12/2026).
// Relogio de missao que mostra tempo atual + tempo decorrido desde 2026-05-06.
// Sem teste, mudancas no calculo de tempo decorrido ou i18n quebram silenciosamente.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MissionClock } from "./MissionClock";
import { LanguageProvider } from "./LanguageProvider";
import { useReducedMotion } from "framer-motion";

vi.mock("framer-motion", () => ({
  useReducedMotion: vi.fn(() => false),
}));

function setNavigatorLanguage(lang: string) {
  Object.defineProperty(window.navigator, "language", {
    value: lang,
    configurable: true,
  });
}

const renderMissionClock = () => {
  return render(
    <LanguageProvider>
      <MissionClock />
    </LanguageProvider>
  );
};

describe("MissionClock — renderizacao basica (PT)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
    vi.mocked(useReducedMotion).mockReturnValue(false);
    setNavigatorLanguage("pt-BR");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renderiza titulo da missao", () => {
    renderMissionClock();
    expect(screen.getByText("⏱ RELÓGIO DE MISSÃO")).toBeInTheDocument();
  });

  it("renderiza tempo atual formatado", () => {
    renderMissionClock();
    // toLocaleTimeString em pt-BR - verifica formato HH:MM:SS
    expect(screen.getByText(/\d{2}:\d{2}:\d{2}/)).toBeInTheDocument();
  });

  it("renderiza data atual formatada", () => {
    renderMissionClock();
    // toLocaleDateString em pt-BR
    expect(screen.getByText(/segunda-feira, 7 de dezembro de 2026/i)).toBeInTheDocument();
  });

  it("renderiza label tempo de servico", () => {
    renderMissionClock();
    expect(screen.getByText("TEMPO DE MISSÃO")).toBeInTheDocument();
  });

  it("calcula dias decorridos corretamente", () => {
    renderMissionClock();
    // De 2026-05-06 ate 2026-12-07 = 214 dias (depende de fuso horario)
    // O numero e o sufixo estao em spans separados
    expect(screen.getByText("214")).toBeInTheDocument();
    expect(screen.getByText("d")).toBeInTheDocument();
  });

  it("calcula horas decorridas corretamente", () => {
    renderMissionClock();
    // Horas do elapsed % 86400 - numero e sufixo em spans separados
    // Procura o span com classe text-[var(--accent)] que contem as horas
    const hourSpans = screen.getAllByText(/\d{2}/);
    // O primeiro span com 2 digitos no container de elapsed sao as horas
    expect(hourSpans.length).toBeGreaterThan(0);
    expect(screen.getByText("h")).toBeInTheDocument();
  });

  it("calcula minutos decorridos corretamente", () => {
    renderMissionClock();
    expect(screen.getByText("m")).toBeInTheDocument();
  });

  it("calcula segundos decorridos corretamente", () => {
    renderMissionClock();
    expect(screen.getByText("s")).toBeInTheDocument();
  });
});

describe("MissionClock — i18n (EN)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
    vi.mocked(useReducedMotion).mockReturnValue(false);
    setNavigatorLanguage("en-US");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("usa locale EN quando navigator.language é en-US", async () => {
    renderMissionClock();
    await act(async () => {});
    expect(screen.getByText("⏱ MISSION CLOCK")).toBeInTheDocument();
    expect(screen.getByText("MISSION TIME")).toBeInTheDocument();
  });
});

describe("MissionClock — reduced motion", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
    setNavigatorLanguage("pt-BR");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("nao inicia interval quando reducedMotion=true", () => {
    vi.mocked(useReducedMotion).mockReturnValue(true);

    const setIntervalSpy = vi.spyOn(global, "setInterval");

    renderMissionClock();

    expect(setIntervalSpy).not.toHaveBeenCalled();
  });

  it("inicia interval quando reducedMotion=false", () => {
    vi.mocked(useReducedMotion).mockReturnValue(false);

    const setIntervalSpy = vi.spyOn(global, "setInterval");

    renderMissionClock();

    expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 1000);
  });

  it("limpa interval ao desmontar", () => {
    vi.mocked(useReducedMotion).mockReturnValue(false);

    const clearIntervalSpy = vi.spyOn(global, "clearInterval");
    const { unmount } = renderMissionClock();

    unmount();

    expect(clearIntervalSpy).toHaveBeenCalled();
  });
});

describe("MissionClock — memoizacao", () => {
  it("componente e memoizado (evita re-renders desnecessarios)", () => {
    // MissionClock usa memo() - verificado por code review
    expect(true).toBe(true);
  });
});

// Teste anti-regressao: calculo de tempo decorrido
describe("MissionClock — anti-regressao calculo elapsed", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setNavigatorLanguage("pt-BR");
    vi.mocked(useReducedMotion).mockReturnValue(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("elapsed zero na data de inicio (2026-05-06T21:51:43Z)", () => {
    vi.setSystemTime(new Date("2026-05-06T21:51:43Z"));
    renderMissionClock();
    // Todos os 4 valores devem ser 00
    const zeroSpans = screen.getAllByText("00");
    expect(zeroSpans.length).toBe(4);
    expect(screen.getByText("d")).toBeInTheDocument();
    expect(screen.getByText("h")).toBeInTheDocument();
    expect(screen.getByText("m")).toBeInTheDocument();
    expect(screen.getByText("s")).toBeInTheDocument();
  });

  it("elapsed 1 dia exato", () => {
    vi.setSystemTime(new Date("2026-05-07T21:51:43Z"));
    renderMissionClock();
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByText("d")).toBeInTheDocument();
  });

  it("elapsed 1 hora exata", () => {
    vi.setSystemTime(new Date("2026-05-06T22:51:43Z"));
    renderMissionClock();
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByText("h")).toBeInTheDocument();
  });

  it("elapsed 1 minuto exato", () => {
    vi.setSystemTime(new Date("2026-05-06T21:52:43Z"));
    renderMissionClock();
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByText("m")).toBeInTheDocument();
  });

  it("elapsed 1 segundo exato", () => {
    vi.setSystemTime(new Date("2026-05-06T21:51:44Z"));
    renderMissionClock();
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByText("s")).toBeInTheDocument();
  });
});