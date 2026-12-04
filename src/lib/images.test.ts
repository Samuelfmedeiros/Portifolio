// Contrato do img() (rodada 2 do loop, 04/12/2026).
// Centraliza as URLs de imagem do catálogo. A regra que importa é SAME-ORIGIN:
// em 30/08/2026 as capas saíram de um CDN externo (img.seu.pet) e os cards
// ficaram com imagem vazia em navegador real (bloqueio de rastreamento/adblock).
// O helper existe pra isso não voltar.
import { describe, it, expect } from "vitest";
import { img } from "./images";

describe("img — same-origin", () => {
  it("devolve string vazia para path vazio", () => {
    expect(img("")).toBe("");
  });

  it("devolve string vazia para valor faltando (capa ausente não quebra)", () => {
    expect(img(undefined as unknown as string)).toBe("");
    expect(img(null as unknown as string)).toBe("");
  });

  it("prefixa barra em path relativo (mesma origem)", () => {
    expect(img("projects/arachne.webp")).toBe("/projects/arachne.webp");
  });

  it("não duplica barra quando o path já vem com ela", () => {
    expect(img("/projects/arachne.webp")).toBe("/projects/arachne.webp");
  });

  it("colapsa múltiplas barras iniciais", () => {
    expect(img("///projects/arachne.webp")).toBe("/projects/arachne.webp");
    expect(img("//projects/arachne.webp")).toBe("/projects/arachne.webp");
  });

  it("preserva URL absoluta (capa hospedada fora)", () => {
    expect(img("https://exemplo.com/capa.webp")).toBe("https://exemplo.com/capa.webp");
    expect(img("http://exemplo.com/capa.webp")).toBe("http://exemplo.com/capa.webp");
  });

  it("é idempotente (aplicar duas vezes não muda)", () => {
    for (const path of ["/projects/arachne.webp", "projects/arachne.webp", "///a/b.webp"]) {
      expect(img(img(path))).toBe(img(path));
    }
  });

  // Regressão do caso 30/08/2026: capa em domínio externo = card vazio no
  // navegador real. Nenhum caminho local pode sair com host estranho.
  it("nunca injeta host externo em path local", () => {
    for (const path of ["/projects/arachne.webp", "projects/arachne.webp", "///x.webp"]) {
      const url = img(path);
      expect(url).not.toContain("://");
      expect(url).not.toContain("img.seu.pet");
      expect(url.startsWith("/")).toBe(true);
    }
  });

  it("mantém o resto do caminho intacto (case, query, extensão)", () => {
    expect(img("/projects/Skills-Shop.WEBP")).toBe("/projects/Skills-Shop.WEBP");
    expect(img("/projects/x.webp?v=2")).toBe("/projects/x.webp?v=2");
  });
});