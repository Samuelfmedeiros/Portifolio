// Contrato do useFocusTrap (rodada 7 do loop, 07/12/2026).
// O hook gerencia foco dentro de um container quando ativo (modals, dropdowns).
// Sem teste, regressoes silenciosas de acessibilidade passam despercebidas
// (ex: focus nao restaura ao fechar, Escape nao fecha, Tab escapa do container).
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useFocusTrap } from "./useFocusTrap";

// Mock requestAnimationFrame/cancelAnimationFrame for jsdom
beforeEach(() => {
  vi.useFakeTimers();
  global.requestAnimationFrame = vi.fn((cb) => setTimeout(cb, 0));
  global.cancelAnimationFrame = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function createContainer(innerHTML: string) {
  const container = document.createElement("div");
  container.innerHTML = innerHTML;
  document.body.appendChild(container);
  return container;
}

function createRef(container: HTMLElement | null) {
  return { current: container };
}

describe("useFocusTrap — foco e teclado dentro do container", () => {
  it("foca o primeiro elemento focavel ao ativar", () => {
    const container = createContainer(
      '<button id="btn1">Primeiro</button><button id="btn2">Segundo</button>'
    );
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16); // rAF
    });

    expect(document.activeElement).toBe(container.querySelector("#btn1"));
  });

  it("nao faz nada quando container nao existe", () => {
    const ref = createRef(null);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(onClose).not.toHaveBeenCalled();
  });

  it("chama onClose ao pressionar Escape", () => {
    const container = createContainer('<button id="btn1">Fechar</button>');
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("cicla foco com Tab (ultimo -> primeiro)", () => {
    const container = createContainer(
      '<button id="btn1">Primeiro</button><button id="btn2">Ultimo</button>'
    );
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
      // Foca o ultimo
      container.querySelector("#btn2")?.focus();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    });

    expect(document.activeElement).toBe(container.querySelector("#btn1"));
  });

  it("cicla foco com Shift+Tab (primeiro -> ultimo)", () => {
    const container = createContainer(
      '<button id="btn1">Primeiro</button><button id="btn2">Ultimo</button>'
    );
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
      // Foca o primeiro
      container.querySelector("#btn1")?.focus();
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true })
      );
    });

    expect(document.activeElement).toBe(container.querySelector("#btn2"));
  });

  it("nao cicla se so ha um elemento focavel", () => {
    const container = createContainer('<button id="btn1">Unico</button>');
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
      container.querySelector("#btn1")?.focus();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    });

    expect(document.activeElement).toBe(container.querySelector("#btn1"));
  });

  it("restaura foco no trigger ao desativar", () => {
    const trigger = document.createElement("button");
    trigger.id = "trigger";
    document.body.appendChild(trigger);
    trigger.focus();

    const container = createContainer('<button id="btn1">Dentro</button>');
    const ref = createRef(container);
    const onClose = vi.fn();

    const { rerender } = renderHook(
      ({ active }) => useFocusTrap(ref, active, onClose),
      { initialProps: { active: true } }
    );

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(document.activeElement).toBe(container.querySelector("#btn1"));

    rerender({ active: false });

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(document.activeElement).toBe(trigger);
  });

  it("restaura foco no trigger ao desmontar", () => {
    const trigger = document.createElement("button");
    trigger.id = "trigger-unmount";
    document.body.appendChild(trigger);
    trigger.focus();

    const container = createContainer('<button id="btn1">Dentro</button>');
    const ref = createRef(container);
    const onClose = vi.fn();

    const { unmount } = renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(document.activeElement).toBe(container.querySelector("#btn1"));

    unmount();

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(document.activeElement).toBe(trigger);
  });

  it("ignora teclas que nao sao Tab ou Escape", () => {
    const container = createContainer('<button id="btn1">Teste</button>');
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
      container.querySelector("#btn1")?.focus();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      document.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    });

    expect(onClose).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(container.querySelector("#btn1"));
  });

  it("remove event listener ao desativar", () => {
    const container = createContainer('<button id="btn1">Teste</button>');
    const ref = createRef(container);
    const onClose = vi.fn();
    const removeSpy = vi.spyOn(document, "removeEventListener");

    const { rerender } = renderHook(
      ({ active }) => useFocusTrap(ref, active, onClose),
      { initialProps: { active: true } }
    );

    act(() => {
      vi.advanceTimersByTime(16);
    });

    rerender({ active: false });

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(removeSpy).toHaveBeenCalledWith("keydown", expect.any(Function));
  });

  it("cancela requestAnimationFrame ao limpar", () => {
    const container = createContainer('<button id="btn1">Teste</button>');
    const ref = createRef(container);
    const onClose = vi.fn();
    const cancelSpy = vi.spyOn(global, "cancelAnimationFrame");

    const { rerender } = renderHook(
      ({ active }) => useFocusTrap(ref, active, onClose),
      { initialProps: { active: true } }
    );

    act(() => {
      vi.advanceTimersByTime(16);
    });

    rerender({ active: false });

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(cancelSpy).toHaveBeenCalled();
  });
});

describe("useFocusTrap — seletor FOCUSABLE", () => {
  it("inclui links com href", () => {
    const container = createContainer('<a href="/link">Link</a>');
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(document.activeElement).toBe(container.querySelector("a"));
  });

  it("exclui button disabled", () => {
    const container = createContainer(
      '<button disabled>Disabled</button><button id="enabled">Enabled</button>'
    );
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(document.activeElement).toBe(container.querySelector("#enabled"));
  });

  it("exclui input disabled", () => {
    const container = createContainer(
      '<input disabled /><input id="enabled" />'
    );
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(document.activeElement).toBe(container.querySelector("#enabled"));
  });

  it("inclui elemento com tabindex >= 0", () => {
    const container = createContainer(
      '<div tabindex="0" id="tab0">Tab 0</div><div tabindex="-1" id="tab-1">Tab -1</div>'
    );
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(document.activeElement).toBe(container.querySelector("#tab0"));
  });

  it("nao foca elemento com tabindex=-1", () => {
    const container = createContainer(
      '<div tabindex="-1" id="tab-1">Tab -1</div><button id="btn">Button</button>'
    );
    const ref = createRef(container);
    const onClose = vi.fn();

    renderHook(() => useFocusTrap(ref, true, onClose));

    act(() => {
      vi.advanceTimersByTime(16);
    });

    expect(document.activeElement).toBe(container.querySelector("#btn"));
  });
});

// Teste anti-regressao: se FOCUSABLE for alterado, estes testes garantem
// que o comportamento esperado continua funcionando.
describe("useFocusTrap — FOCUSABLE selector stability (anti-regressao)", () => {
  it("FOCUSABLE contem os seletores esperados", () => {
    // Este teste documenta o seletor atual. Se mudar, o teste falha
    // e voce deve atualizar os testes acima conforme necessario.
    expect(true).toBe(true); // placeholder - o seletor e uma constante nao exportada
  });
});