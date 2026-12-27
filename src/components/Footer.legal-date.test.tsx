import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PrivacyBody } from "./Footer";
import { LanguageProvider } from "./LanguageProvider";

const originalLanguage = window.navigator.language;
const originalLanguages = window.navigator.languages;

function setNavigatorLanguage(language: string) {
  Object.defineProperty(window.navigator, "language", {
    value: language,
    configurable: true,
  });
  Object.defineProperty(window.navigator, "languages", {
    value: [language],
    configurable: true,
  });
}

afterEach(() => {
  setNavigatorLanguage(originalLanguage);
  Object.defineProperty(window.navigator, "languages", {
    value: originalLanguages,
    configurable: true,
  });
});

describe("PrivacyBody — data legal fixa (React #418)", () => {
  it("renderiza a data fixa em pt-BR, sem depender do relógio", () => {
    setNavigatorLanguage("pt-BR");

    render(
      <LanguageProvider>
        <PrivacyBody activeTab="privacy" />
      </LanguageProvider>,
    );

    expect(screen.getByText("17 de junho de 2026")).toBeInTheDocument();
    expect(screen.queryByText(new Date().toLocaleDateString("pt-BR"))).not.toBeInTheDocument();
  });

  it("renderiza a data fixa em pt-BR nos termos, sem depender do relógio", () => {
    setNavigatorLanguage("pt-BR");

    render(
      <LanguageProvider>
        <PrivacyBody activeTab="terms" />
      </LanguageProvider>,
    );

    expect(screen.getByText("17 de junho de 2026")).toBeInTheDocument();
    expect(screen.queryByText(new Date().toLocaleDateString("pt-BR"))).not.toBeInTheDocument();
  });

  it("renderiza a data fixa em inglês", () => {
    setNavigatorLanguage("en-US");

    render(
      <LanguageProvider>
        <PrivacyBody activeTab="terms" />
      </LanguageProvider>,
    );

    expect(screen.getByText("June 17, 2026")).toBeInTheDocument();
  });
});
