import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

/**
 * Contrato de useAnalytics (useAnalytics.ts):
 * - Só funciona client-side (window.umami?.track)
 * - Retorna objeto com função `track` que recebe AnalyticsEvent
 * - Eventos mapeiam para nomes do Umami via EVENT_NAMES
 * - Silenciosamente ignora se window.umami não existe ou track não existe
 * - Tipos de eventos: section_view, project_click, project_filter, contact_submit,
 *   contact_error, skill_view, external_link, theme_toggle, game_play,
 *   keyboard_shortcut, nav_click, back_to_top, cursor_magnet, cv_download,
 *   terminal_command
 */

const originalWindow = global.window;

beforeEach(() => {
  // Reset window.umami
  delete (global as { window: { umami?: { track?: () => void } } }).window?.umami;
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function setupUmamiMock() {
  const track = vi.fn();
  vi.stubGlobal("window", { umami: { track } });
  return track;
}

describe("useAnalytics", () => {
  it("retorna função track", () => {
    const { result } = renderHook(() => require("@/hooks/useAnalytics").useAnalytics());
    expect(typeof result.current.track).toBe("function");
  });

  it("chama window.umami.track com nome e data do evento", () => {
    const track = setupUmamiMock();
    const { result } = renderHook(() => require("@/hooks/useAnalytics").useAnalytics());

    act(() => {
      result.current.track({ type: "section_view", section: "profile" });
    });

    expect(track).toHaveBeenCalledWith("section_view", { section: "profile" });
  });

  it("mapeia todos os tipos de evento para nomes do Umami", () => {
    const track = setupUmamiMock();
    const { result } = renderHook(() => require("@/hooks/useAnalytics").useAnalytics());

    const eventos: Array<{ type: string; data: Record<string, unknown> }> = [
      { type: "section_view", data: { section: "projects" } },
      { type: "project_click", data: { project: "arachne" } },
      { type: "project_filter", data: { filter: "featured" } },
      { type: "contact_submit", data: {} },
      { type: "contact_error", data: { error: "rate limit" } },
      { type: "skill_view", data: { skill: "typescript" } },
      { type: "external_link", data: { url: "https://github.com", label: "GitHub" } },
      { type: "theme_toggle", data: { theme: "dark" } },
      { type: "game_play", data: { game: "snake" } },
      { type: "keyboard_shortcut", data: { key: "g" } },
      { type: "nav_click", data: { section: "contact" } },
      { type: "back_to_top", data: {} },
      { type: "cursor_magnet", data: { target: "button" } },
      { type: "cv_download", data: { hasName: true, hasEmail: false } },
      { type: "terminal_command", data: { label: "help" } },
    ];

    eventos.forEach(({ type, data }) => {
      track.mockClear();
      act(() => {
        result.current.track({ type: type as any, ...data });
      });
      expect(track).toHaveBeenCalledWith(type, data);
    });
  });

  it("ignora silenciosamente quando window.umami nao existe", () => {
    vi.stubGlobal("window", {});
    const { result } = renderHook(() => require("@/hooks/useAnalytics").useAnalytics());

    expect(() => {
      act(() => {
        result.current.track({ type: "section_view", section: "profile" });
      });
    }).not.toThrow();
  });

  it("ignora silenciosamente quando window.umami.track nao existe", () => {
    vi.stubGlobal("window", { umami: {} });
    const { result } = renderHook(() => require("@/hooks/useAnalytics").useAnalytics());

    expect(() => {
      act(() => {
        result.current.track({ type: "section_view", section: "profile" });
      });
    }).not.toThrow();
  });

  it("nao chama track em SSR (window undefined)", () => {
    vi.stubGlobal("window", undefined);
    const { result } = renderHook(() => require("@/hooks/useAnalytics").useAnalytics());

    expect(() => {
      act(() => {
        result.current.track({ type: "section_view", section: "profile" });
      });
    }).not.toThrow();
  });

  it("track function é estável (useCallback sem deps)", () => {
    const { result, rerender } = renderHook(() => require("@/hooks/useAnalytics").useAnalytics());
    const track1 = result.current.track;
    rerender();
    const track2 = result.current.track;
    expect(track1).toBe(track2);
  });
});