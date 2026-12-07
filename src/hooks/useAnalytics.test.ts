// Contrato do useAnalytics (rodada 5 do loop, 07/12/2026).
// O hook centraliza todos os eventos de analytics do Portifolio Samuel.
// Sem teste, mudança no mapeamento de evento passa silenciosa e quebra
// o tracking em producao (ja aconteceu: evento renomeado sem atualizar o hook).
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useAnalytics } from "./useAnalytics";
import { renderHook, act } from "@testing-library/react";

const mockTrack = vi.fn();

beforeEach(() => {
  vi.stubGlobal("window", {
    umami: { track: mockTrack },
  });
  mockTrack.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useAnalytics — mapeamento de eventos", () => {
  it("devolve track function", () => {
    const { result } = renderHook(() => useAnalytics());
    expect(typeof result.current.track).toBe("function");
  });

  it("envia section_view com section", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "section_view", section: "projects" });
    });
    expect(mockTrack).toHaveBeenCalledWith("section_view", { section: "projects" });
  });

  it("envia project_click com project", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "project_click", project: "arachne" });
    });
    expect(mockTrack).toHaveBeenCalledWith("project_click", { project: "arachne" });
  });

  it("envia project_filter com filter", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "project_filter", filter: "ai" });
    });
    expect(mockTrack).toHaveBeenCalledWith("project_filter", { filter: "ai" });
  });

  it("envia contact_submit sem dados extras", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "contact_submit" });
    });
    expect(mockTrack).toHaveBeenCalledWith("contact_submit", {});
  });

  it("envia contact_error com error", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "contact_error", error: "validation_failed" });
    });
    expect(mockTrack).toHaveBeenCalledWith("contact_error", { error: "validation_failed" });
  });

  it("envia skill_view com skill", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "skill_view", skill: "Python" });
    });
    expect(mockTrack).toHaveBeenCalledWith("skill_view", { skill: "Python" });
  });

  it("envia external_link com url e label", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "external_link", url: "https://github.com", label: "GitHub" });
    });
    expect(mockTrack).toHaveBeenCalledWith("external_link", { url: "https://github.com", label: "GitHub" });
  });

  it("envia theme_toggle com theme", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "theme_toggle", theme: "dark" });
    });
    expect(mockTrack).toHaveBeenCalledWith("theme_toggle", { theme: "dark" });
  });

  it("envia game_play com game", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "game_play", game: "blackhole" });
    });
    expect(mockTrack).toHaveBeenCalledWith("game_play", { game: "blackhole" });
  });

  it("envia keyboard_shortcut com key", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "keyboard_shortcut", key: "g" });
    });
    expect(mockTrack).toHaveBeenCalledWith("keyboard_shortcut", { key: "g" });
  });

  it("envia nav_click com section", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "nav_click", section: "contact" });
    });
    expect(mockTrack).toHaveBeenCalledWith("nav_click", { section: "contact" });
  });

  it("envia back_to_top sem dados extras", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "back_to_top" });
    });
    expect(mockTrack).toHaveBeenCalledWith("back_to_top", {});
  });

  it("envia cursor_magnet com target", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "cursor_magnet", target: "project-card" });
    });
    expect(mockTrack).toHaveBeenCalledWith("cursor_magnet", { target: "project-card" });
  });

  it("envia cv_download com hasName e hasEmail", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "cv_download", hasName: true, hasEmail: false });
    });
    expect(mockTrack).toHaveBeenCalledWith("cv_download", { hasName: true, hasEmail: false });
  });

  it("envia terminal_command com label", () => {
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "terminal_command", label: "help" });
    });
    expect(mockTrack).toHaveBeenCalledWith("terminal_command", { label: "help" });
  });
});

describe("useAnalytics — SSR e ausencia de Umami", () => {
  it("ignora silenciosamente quando umami.track nao existe", () => {
    vi.stubGlobal("window", {});
    const { result } = renderHook(() => useAnalytics());
    act(() => {
      result.current.track({ type: "section_view", section: "profile" });
    });
    // Nao deve ter chamado track (nao existe)
    expect(mockTrack).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("track function e estavel entre re-renders", () => {
    const { result, rerender } = renderHook(() => useAnalytics());
    const primeiro = result.current.track;
    rerender();
    rerender();
    expect(result.current.track).toBe(primeiro);
  });
});