"use client";

import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { lojaProdutoHref } from "@/lib/utm";

/**
 * CTA de fim de conteúdo — variação pedida pelo @moedas em 01/12/2026.
 *
 * O CTA do hero levava 7 visitantes/7d à HOME da loja e nenhum abria /p/<slug>.
 * Aqui o destino é a página do produto, não a vitrine, e o texto nasce do problema
 * de quem chegou ao fim da página ("dizer pronto sem prova") em vez de nomear a loja.
 *
 * O produto é fixo no componente de propósito: trocar de destino é mudar UMA linha.
 */
const PRODUTO_SLUG = "gates-por-stack";

export default function ShopCtaFim() {
  const { t } = useLanguage();
  const href = lojaProdutoHref(PRODUTO_SLUG, "fim-conteudo");

  return (
    <motion.aside
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
      className="rounded-xl border border-[var(--border)] bg-[var(--bg-card,#ffffff)] p-6 md:p-8"
      data-analytics-id="end.shop"
    >
      <div className="flex items-start gap-3">
        <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-lg md:text-xl font-semibold">{t("end.shop.titulo")}</h2>
          <p className="mt-2 text-sm md:text-base opacity-80">{t("end.shop.texto")}</p>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm md:text-base font-medium underline underline-offset-4 hover:opacity-80"
            data-analytics-id="end.shop.cta"
          >
            {t("end.shop.cta")}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
          <p className="mt-2 text-xs opacity-60">{t("end.shop.nota")}</p>
        </div>
      </div>
    </motion.aside>
  );
}
