// Contrato dos links de pagamento da consultoria (rodada 2 do loop, 04/12/2026).
// Os dois configs são 100% getter de env: sem env o botão NÃO aparece (o
// componente retorna null quando `enabled` é false). O perigo aquí é o meio
// termo — env preenchida com espaço em branco ou com o nome trocado, que
// renderiza botão levando para lugar nenhum, ou esconde o botão sem ninguém
// notar. Nenhum dos dois quebra build.
import { describe, it, expect, afterEach, vi } from "vitest";
import { STRIPE_CONSULTING_CONFIG } from "./stripe-consulting";
import { MP_CONSULTING_CONFIG } from "./mercadopago-consulting";

afterEach(() => {
  vi.unstubAllEnvs();
});

const STRIPE_ENV = "NEXT_PUBLIC_STRIPE_CONSULTING_LINK";
const MP_ENV = "NEXT_PUBLIC_MP_CONSULTING_LINK";

describe("link de pagamento — Stripe", () => {
  it("fica desabilitado sem a env", () => {
    vi.stubEnv(STRIPE_ENV, undefined);
    expect(STRIPE_CONSULTING_CONFIG.paymentLink).toBe("");
    expect(STRIPE_CONSULTING_CONFIG.enabled).toBe(false);
  });

  it("devolve o link e habilita quando a env existe", () => {
    vi.stubEnv(STRIPE_ENV, "https://buy.stripe.com/test-abc");
    expect(STRIPE_CONSULTING_CONFIG.paymentLink).toBe("https://buy.stripe.com/test-abc");
    expect(STRIPE_CONSULTING_CONFIG.enabled).toBe(true);
  });

  it("env vazia não habilita (string vazia é falsy)", () => {
    vi.stubEnv(STRIPE_ENV, "");
    expect(STRIPE_CONSULTING_CONFIG.paymentLink).toBe("");
    expect(STRIPE_CONSULTING_CONFIG.enabled).toBe(false);
  });

  // Perigo real: env com espaço em branco viraria href="   " — botão renderizado
  // que não leva a lugar nenhum.
  it("env só com espaço não habilita e não devolve href quebrado", () => {
    vi.stubEnv(STRIPE_ENV, "   ");
    expect(STRIPE_CONSULTING_CONFIG.paymentLink).toBe("");
    expect(STRIPE_CONSULTING_CONFIG.enabled).toBe(false);
  });

  it("mascara espaço sobrando no valor (href limpo)", () => {
    vi.stubEnv(STRIPE_ENV, "  https://buy.stripe.com/test-abc \n");
    expect(STRIPE_CONSULTING_CONFIG.paymentLink).toBe("https://buy.stripe.com/test-abc");
    expect(STRIPE_CONSULTING_CONFIG.enabled).toBe(true);
  });
});

describe("link de pagamento — Mercado Pago", () => {
  it("fica desabilitado sem a env", () => {
    vi.stubEnv(MP_ENV, undefined);
    expect(MP_CONSULTING_CONFIG.paymentLink).toBe("");
    expect(MP_CONSULTING_CONFIG.enabled).toBe(false);
  });

  it("devolve o link e habilita quando a env existe", () => {
    vi.stubEnv(MP_ENV, "https://mpago.la/test-abc");
    expect(MP_CONSULTING_CONFIG.paymentLink).toBe("https://mpago.la/test-abc");
    expect(MP_CONSULTING_CONFIG.enabled).toBe(true);
  });

  it("env só com espaço não habilita e não devolve href quebrado", () => {
    vi.stubEnv(MP_ENV, "\t \n");
    expect(MP_CONSULTING_CONFIG.paymentLink).toBe("");
    expect(MP_CONSULTING_CONFIG.enabled).toBe(false);
  });

  it("mascara espaço sobrando no valor (href limpo)", () => {
    vi.stubEnv(MP_ENV, " https://mpago.la/test-abc  ");
    expect(MP_CONSULTING_CONFIG.paymentLink).toBe("https://mpago.la/test-abc");
  });
});

// Copy/cola de nome de env silencia um caminho de pagamento inteiro: o
// componente some e ninguém vê no build.
describe("os dois configs leem envs independentes", () => {
  it("setar só a do Stripe não habilita a do Mercado Pago", () => {
    vi.stubEnv(STRIPE_ENV, "https://buy.stripe.com/test-abc");
    vi.stubEnv(MP_ENV, undefined);
    expect(STRIPE_CONSULTING_CONFIG.enabled).toBe(true);
    expect(MP_CONSULTING_CONFIG.enabled).toBe(false);
  });

  it("setar só a do Mercado Pago não habilita a do Stripe", () => {
    vi.stubEnv(MP_ENV, "https://mpago.la/test-abc");
    vi.stubEnv(STRIPE_ENV, undefined);
    expect(MP_CONSULTING_CONFIG.enabled).toBe(true);
    expect(STRIPE_CONSULTING_CONFIG.enabled).toBe(false);
  });

  it("nenhum dos dois devolve o link do outro", () => {
    vi.stubEnv(STRIPE_ENV, "https://buy.stripe.com/so-stripe");
    vi.stubEnv(MP_ENV, "https://mpago.la/so-mp");
    expect(MP_CONSULTING_CONFIG.paymentLink).not.toContain("stripe");
    expect(STRIPE_CONSULTING_CONFIG.paymentLink).not.toContain("mpago");
  });
});