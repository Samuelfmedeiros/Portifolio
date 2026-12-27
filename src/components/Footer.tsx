"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Mail, Copy, Check, Shield, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BuyMeACoffeeIcon } from "@/components/monetization/BuyMeACoffee";
import { GitHubSponsorsIcon } from "@/components/monetization/GitHubSponsors";
import { BMC_CONFIG, GITHUB_SPONSORS_CONFIG } from "@/lib/monetization";
import { comUtm } from "@/lib/utm";
import { useAnalytics } from "@/hooks/useAnalytics";
import { DownloadModal } from "./DownloadModal";
import { useLanguage } from "@/lib/i18n";
import { useFocusTrap } from "@/hooks/useFocusTrap";

// Fonte única do e-mail do rodapé (botão de copiar + link mailto).
const EMAIL = "samuelandrademedeiros@gmail.com";

// Data REAL da última alteração dos textos legais — não usar `new Date()` aqui:
// o HTML estático é gerado num build e o cliente hidrata em outra data/hora/fuso,
// o que disparava React #418 em /privacidade e /termos.
// Base: commit 564f8e6 (2026-06-17) introduziu os textos PT/EN de privacidade e termos;
// desde então só houve refatoração/localização da estrutura, não mudança de conteúdo.
const LEGAL_UPDATED_AT = {
  pt: { privacy: "17 de junho de 2026", terms: "17 de junho de 2026" },
  en: { privacy: "June 17, 2026", terms: "June 17, 2026" },
} as const;

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

export function PrivacyContent({ activeTab, onTabChange }: { activeTab: 'privacy' | 'terms'; onTabChange: (tab: 'privacy' | 'terms') => void }) {
  const { t, locale } = useLanguage();
  const dateLocale = locale === "en" ? "en-US" : "pt-BR";
  return (
    <>
      {/* Tabs */}
      <div className="flex border-b border-[var(--border)]/50 mb-6">
        <button
          onClick={() => onTabChange('privacy')}
          className={`flex-1 py-2 text-center font-mono text-sm ${activeTab === 'privacy' ? 'text-[var(--accent)] border-b-2 border-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors'}`}
          aria-current={activeTab === 'privacy' ? 'page' : undefined}
        >
          {t("modal.tab.privacy")}
        </button>
        <button
          onClick={() => onTabChange('terms')}
          className={`flex-1 py-2 text-center font-mono text-sm ${activeTab === 'terms' ? 'text-[var(--accent)] border-b-2 border-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors'}`}
          aria-current={activeTab === 'terms' ? 'page' : undefined}
        >
          {t("modal.tab.terms")}
        </button>
      </div>
      <PrivacyBody activeTab={activeTab} />
    </>
  );
}

/**
 * Corpo do texto legal (privacidade/termos), sem tabs nem container de modal.
 * Extraido em 08/11/2026 para as rotas /privacidade e /termos renderizarem o
 * conteudo INLINE: antes elas montavam o PrivacyModal com open={true}, cujo
 * backdrop `fixed inset-0 z-[9999]` cobria a navbar (z-50) e o visitante nao
 * conseguia navegar de volta — o sintoma relatado como "navbar nao acompanha".
 */
export function PrivacyBody({ activeTab }: { activeTab: 'privacy' | 'terms' }) {
  const { t, locale } = useLanguage();
  const legalUpdatedAt = LEGAL_UPDATED_AT[locale === "en" ? "en" : "pt"][activeTab];
  return (
    // text-sm (14px) em vez de text-xs (12px): no mobile o texto legal em 12px
    // mono ficava difícil de ler e o Samuel reportou como texto "cortado" ao
    // ler o print (08/11/2026). leading-relaxed mantém o respiro entre linhas.
    <div className="space-y-4 text-sm font-mono text-[var(--text-secondary)] leading-relaxed">
                {activeTab === 'privacy' && (
                  <>
                    <p>
                      <strong className="text-[var(--text-primary)]">{t("modal.updated")}:</strong> {legalUpdatedAt}
                    </p>

                    <h3 className="text-sm text-[var(--accent)] mt-4">{t("privacy.section1.title")}</h3>
                    <p>
                      {t("privacy.section1.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("privacy.section2.title")}</h3>
                    <p>
                      {t("privacy.section2.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("privacy.section3.title")}</h3>
                    <p>
                      {t("privacy.section3.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("privacy.section4.title")}</h3>
                    <p>
                      {t("privacy.section4.text")}
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>{t("privacy.rights.access")}</li>
                      <li>{t("privacy.rights.correction")}</li>
                      <li>{t("privacy.rights.deletion")}</li>
                      <li>{t("privacy.rights.revocation")}</li>
                      <li>{t("privacy.rights.portability")}</li>
                    </ul>

                    <h3 className="text-sm text-[var(--accent)]">{t("privacy.section5.title")}</h3>
                    <p>
                      {t("privacy.section5.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)] mt-4">{t("privacy.section5.1.title")}</h3>
                    <p>
                      {t("privacy.section5.1.text1")}
                    </p>
                    <p>
                      {t("privacy.section5.1.text2")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("privacy.section6.title")}</h3>
                    <p>
                      {t("privacy.section6.text")}
                    </p>
                    </>
                    )}

                    {activeTab === 'terms' && (
                  <>
                    <p>
                      <strong className="text-[var(--text-primary)]">{t("modal.updated")}:</strong> {legalUpdatedAt}
                    </p>

                    <h3 className="text-sm text-[var(--accent)] mt-4">{t("terms.section1.title")}</h3>
                    <p>
                      {t("terms.section1.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("terms.section2.title")}</h3>
                    <p>
                      {t("terms.section2.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("terms.section3.title")}</h3>
                    <p>
                      {t("terms.section3.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("terms.section4.title")}</h3>
                    <p>
                      {t("terms.section4.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("terms.section5.title")}</h3>
                    <p>
                      {t("terms.section5.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("terms.section6.title")}</h3>
                    <p>
                      {t("terms.section6.text")}
                    </p>

                    <h3 className="text-sm text-[var(--accent)]">{t("terms.section7.title")}</h3>
                    <p>
                      {t("terms.section7.text")}
                    </p>
                  </>
                )}
    </div>
  );
}

export function PrivacyModal({ open, onClose, activeTab, onTabChange }: { open: boolean; onClose: () => void; activeTab: 'privacy' | 'terms'; onTabChange: (tab: 'privacy' | 'terms') => void }) {
  const { t } = useLanguage();
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(modalRef, open, onClose);
  if (!open) return null;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[9998] bg-black/60 backdrop-blur-sm"
          />
          {/* Modal */}
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            onClick={onClose}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={activeTab === 'privacy' ? t("modal.privacy.title") : t("modal.terms.title")}
          >
            <div onClick={(e) => e.stopPropagation()} className="glass rounded-xl border border-[var(--border)]/50 backdrop-blur-md shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6 md:p-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[var(--accent)]" />
                  <h2 className="font-mono text-lg text-[var(--accent)]">
                    {activeTab === 'privacy' ? t("modal.privacy.title") : t("modal.terms.title")}
                  </h2>
                </div>
                <button
                  onClick={onClose}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  aria-label={t("modal.close")}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <PrivacyContent activeTab={activeTab} onTabChange={onTabChange} />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function Footer() {
  const [copied, setCopied] = useState(false);
  // Hydration-safe (#418): `new Date()` direto no JSX diverge entre server (UTC)
  // e client (fuso local) → React #418 em qualquer visitante após 21h BRT.
  // null no 1º paint = render idêntico server/client; valores reais pós-hidratação.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hora local só pós-hidratação; new Date() no JSX divergia server(UTC)/client (#418)
    setNow(new Date());
  }, []);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>('privacy');
  const { track } = useAnalytics();
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  // GSC mediu 404 em /cdn-cgi/l/email-protection: o Cloudflare Email Obfuscation
  // reescreve todo href="mailto:" do HTML servido e o crawler segue esse caminho,
  // que a origem não serve. Montar o mailto só no cliente (pós-hidratação) evita
  // que o CF reescreva — o HTML estático sai com #contato, que existe na página.
  // Medido 24/11/2026 no perfil moedas (mesmo defeito corrigido no safmarket).
  const [emailHref, setEmailHref] = useState("#contato");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mailto só pós-hidratação para fugir do Email Obfuscation do Cloudflare
    setEmailHref(`mailto:${EMAIL}`);
  }, []);
  const { t, locale } = useLanguage();

  // As abas do modal de privacidade/termos precisam escrever no estado do Footer:
  // sem isso clicar na outra aba não muda nada (e as páginas /privacidade e /termos
  // não compilavam — TS2741, prop obrigatória ausente).
  const handleTabChange = (tab: 'privacy' | 'terms') => {
    setActiveTab(tab);
  };
  const dateLocale = locale === "en" ? "en-US" : "pt-BR";

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(EMAIL);
    setCopied(true);
    track({ type: "external_link", url: "email", label: t("footer.copy.email", "Copiar email") });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <footer className="border-t border-[var(--border)] mt-20" role="contentinfo">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div>
            <h3 className="font-mono text-sm text-[var(--accent)] mb-2">
              Samuel Medeiros
            </h3>
            <p className="text-xs font-mono text-[var(--text-secondary)]">
              {t("footer.brand.desc")}
            </p>
            <span className="relative inline-flex group">
              <button
                onClick={handleCopyEmail}
                className="flex items-center gap-1.5 py-1.5 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                // WCAG 2.5.3 (label in name): o nome acessível TEM de conter o texto
                // visível — o e-mail, ou "Copiado!" no estado pós-clique. Só
                // "Copiar email" reprovava em label-content-name-mismatch no axe de
                // produção (todas as rotas, 2 nós).
                aria-label={`${copied ? t("footer.copied") : t("footer.copy.email")}: ${EMAIL}`}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {/* O texto visível alterna para "Copiado!" no clique; o aria-label
                    acima acompanha o estado para não quebrar a regra 2.5.3. */}
                <span>{copied ? t("footer.copied") : EMAIL}</span>
              </button>
              {/* Tooltip FORA do botão: dentro dele o texto ("Clique para copiar")
                  entra no conteúdo visível no hover e volta a quebrar a 2.5.3,
                  porque o nome acessível não contém essa frase. */}
              <span aria-hidden="true" className={`pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded text-[10px] font-mono bg-[var(--bg-secondary)]/90 text-[var(--text-primary)] whitespace-nowrap transition-opacity duration-200 ${copied ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
                {copied ? " " + t("footer.copied") : t("footer.copy.tooltip")}
              </span>
            </span>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-mono text-sm text-[var(--accent)] mb-2">
              {t("footer.social.title")}
            </h3>
            <div className="flex gap-4">
              <a
                href="https://github.com/Samuelfmedeiros"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                aria-label="GitHub"
                onClick={() => track({ type: "external_link", url: "github", label: "GitHub" })}
              >
                <GithubIcon className="w-5 h-5" />
              </a>
              <a
                href="https://linkedin.com/in/samuelandrademedeiros"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                aria-label="LinkedIn"
                onClick={() => track({ type: "external_link", url: "linkedin", label: "LinkedIn" })}
              >
                <LinkedinIcon className="w-5 h-5" />
              </a>
              <a
                href="https://wa.me/556191191722"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--whatsapp)] transition-colors"
                aria-label="WhatsApp"
                onClick={() => track({ type: "external_link", url: "whatsapp", label: "WhatsApp" })}
              >
                <WhatsAppIcon className="w-5 h-5" />
              </a>
              <a
                href={emailHref}
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                aria-label={t("aria.email", "Email")}
                onClick={() => track({ type: "external_link", url: "mail", label: t("aria.email", "Email") })}
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Projetos */}
          <div>
            <h3 className="font-mono text-sm text-[var(--accent)] mb-2">
              {t("footer.projects.title")}
            </h3>
            <div className="flex flex-col gap-1.5">
              <Link
                href="/servico"
                data-testid="footer-servico"
                className="text-xs font-mono text-[var(--accent)] hover:underline transition-colors py-1.5 inline-block"
                onClick={() => track({ type: "external_link", url: "/servico", label: t("footer.servico", "Serviço") })}
              >
                {t("footer.servico", "Serviço — automação com IA")} →
              </Link>
              <a
                href={comUtm("https://seu.pet", { medium: "footer", campaign: "portfolio", content: "dogwalk" })}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors py-1.5 inline-block"
                onClick={() => track({ type: "external_link", url: "seu.pet", label: "DogWalk" })}
              >
                DogWalk
              </a>
              <a
                href={comUtm("https://arachne.seu.pet", { medium: "footer", campaign: "portfolio", content: "arachne" })}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors py-1.5 inline-block"
                onClick={() => track({ type: "external_link", url: "arachne", label: "Arachne" })}
              >
                Arachne
              </a>
              <a
                href={comUtm("https://lifelog.seu.pet", { medium: "footer", campaign: "portfolio", content: "lifelog" })}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors py-1.5 inline-block"
                onClick={() => track({ type: "external_link", url: "lifelog", label: "LifeLog" })}
              >
                LifeLog
              </a>
              <a
                href="https://github.com/Samuelfmedeiros"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors py-1.5 inline-block"
                onClick={() => track({ type: "external_link", url: "github-projects", label: "GitHub" })}
              >
                GitHub →
              </a>
            </div>
          </div>

          {/* Info */}
          <div>
            <h3 className="font-mono text-sm text-[var(--accent)] mb-2">
              {t("footer.cv.title")}
            </h3>
            <button
              onClick={() => { setShowDownloadModal(true); track({ type: "external_link", url: "cv-download", label: t("hero.btn.cv", "Baixar Currículo") }); }}
              className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors block py-1.5"
            >
              {t("footer.cv.download")}
            </button>
            {/* Support buttons — discreet, no consent needed */}
            <div className="flex items-center gap-3 mt-3">
              {BMC_CONFIG.enabled && (
                <a
                  href={BMC_CONFIG.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-1 py-1 text-[10px] font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                  aria-label="Buy me a coffee"
                  onClick={() => track({ type: "external_link", url: "buymeacoffee", label: "Buy me a coffee" })}
                >
                  <BuyMeACoffeeIcon className="w-3.5 h-3.5" />
                  <span>Coffee</span>
                </a>
              )}
              {GITHUB_SPONSORS_CONFIG.enabled && (
                <a
                  href={GITHUB_SPONSORS_CONFIG.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-1 text-[10px] font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                  aria-label="GitHub Sponsors"
                  onClick={() => track({ type: "external_link", url: "github-sponsors", label: "GitHub Sponsors" })}
                >
                  <GitHubSponsorsIcon className="w-3.5 h-3.5" />
                  <span>Sponsor</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* LGPD / Privacy Section */}
        <div id="privacidade" className="mb-8 p-4 rounded-lg border border-[var(--border)]/30 bg-[var(--bg-primary)]/20">
          <div className="flex items-start gap-3">
            <Shield className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-mono text-xs text-[var(--accent)] mb-1">
                {t("footer.lgpd.title")}
              </h3>
              <p className="text-[11px] font-mono text-[var(--text-secondary)] leading-relaxed">
                {t("footer.lgpd.text")}
              </p>
              <button
                onClick={() => {
                  setPrivacyOpen(true);
                  setActiveTab('privacy');
                  track({ type: "external_link", url: "privacy", label: "Política de Privacidade" });
                }}
                className="mt-2 py-1.5 inline-block text-[11px] font-mono text-[var(--accent)] hover:underline transition-colors"
              >
                {t("footer.lgpd.link")}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs font-mono text-[var(--text-secondary)]">
            © {now ? now.getFullYear() : 2026} {t("footer.copyright")}
          </p>
          <p className="text-[10px] font-mono text-[var(--text-secondary)]">
            {t("footer.updated")}: {now ? now.toLocaleDateString(dateLocale) : ""}
          </p>
          <p className="text-[10px] font-mono text-[var(--text-secondary)]">
            {t("footer.version")}
          </p>
        </div>
      </div>

      {/* Privacy/Terms Modal */}
      <PrivacyModal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />
      <DownloadModal
        open={showDownloadModal}
        onClose={() => setShowDownloadModal(false)}
      />
    </footer>
  );
}
