import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileSection } from "@/components/ProfileSection";
import { ProjectHangar } from "@/components/ProjectHangar";
import { HangarSkeleton } from "@/components/HangarSkeleton";
import { FadeInSection } from "@/components/FadeInSection";
import { LazyGameShowcase } from "@/components/LazyGameShowcase";
import { LazyContactForm } from "@/components/LazyContactForm";
import { getRepos } from "@/lib/github";
import { STATIC_PROJECTS, GAME_PROJECTS } from "@/lib/staticProjects";
import { orderProjects } from "@/lib/projectOrder";
import { isCuratedRepo } from "@/lib/projectCuration";
import { BlogSection } from "@/components/BlogSection";
import { getLatestLifelogPosts } from "@/lib/lifelogRss";
import ShopCtaFim from "@/components/ShopCtaFim";

// ISR: revalida a página a cada 30min — garante que posts novos do LifeLog
// apareçam na seção Blog sem precisar de novo deploy (Samuel 09/08/2026).
export const revalidate = 1800;

/**
 * 🔴 04/12/2026 — canonical da HOME saía com `/index` no final em produção.
 *
 * Medido em https://portifolio.seu.pet/ (04/12/2026): `<link rel="canonical"
 * href="https://portifolio.seu.pet/index">` e os DOIS hreflang (`pt-BR`,
 * `x-default`) no mesmo formato. A home é a URL mais importante do site — com
 * `/index` ela virava uma página DIFERENTE da que o Google indexa em `/`, e o
 * hreflang apontava para uma URL canônica que ninguém visita.
 *
 * Causa raiz: o layout raiz declara `alternates.canonical: "./"` (relativo à
 * rota atual). Nas rotas filhas isso funciona (`/privacidade`, `/termos`,
 * `/servico` medidos corretos), mas na raiz o Next resolve `"./"` contra o
 * pathname `/` e devolve `/index`.
 *
 * Correção: absoluto aqui na home, só nela. `languages` é redeclarado porque o
 * Next mescla `alternates` de forma rasa — sobrescrever só `canonical` perderia
 * os hreflang do layout. As outras rotas continuam herdando o layout, que está
 * certo nelas.
 */
export const metadata: Metadata = {
  alternates: {
    canonical: "/",
    languages: {
      "pt-BR": "/",
      "x-default": "/",
    },
  },
};

export async function getProjectData() {
  const repos = await getRepos();
  // Curadoria (Samuel 24/10/2026): só entra repo com topic `featured`, nunca
  // fork nem repo de skill. Ver isCuratedRepo / projectCuration.ts.
  const filteredRepos = repos.filter(isCuratedRepo);

  // Merge static + API, deduplicating by name (static data takes precedence for featured fields)
  const repoMap = new Map<string, typeof STATIC_PROJECTS[0]>();
  for (const r of filteredRepos) repoMap.set(r.name, r);
  for (const r of STATIC_PROJECTS) repoMap.set(r.name, r);
  const allProjects = Array.from(repoMap.values());
  // Ordem dos cards: TatuEngine primeiro, depois DogWalk (Samuel 14/11/2026).
  // A prioridade mora em projectOrder.ts — lista explícita, testada, sem o
  // bug de dois `if` disputando o primeiro lugar.
  const ordered = orderProjects(allProjects);

  // Split games from other projects
  const games = ordered.filter((r) => GAME_PROJECTS.includes(r.name));
  // Sort games by GAME_PROJECTS order (Samuel: memory-matrix → simon-game → code-typing → terminal → asteroid-dodge)
  games.sort((a, b) => GAME_PROJECTS.indexOf(a.name) - GAME_PROJECTS.indexOf(b.name));
  const projects = ordered.filter((r) => !GAME_PROJECTS.includes(r.name));

  return { projects, games };
}

async function HangarWithData() {
  const { projects } = await getProjectData();
  return <ProjectHangar repos={projects} />;
}

// #31 (14/08/2026): Games como ÚLTIMA seção da página (Samuel, PDF 12/08)
export async function GamesWithData() {
  const { games } = await getProjectData();
  if (games.length === 0) return null;
  return (
    <section id="games" className="" data-track-section="games">
      {/*  Bloco perf 12/08/2026 — lazy-hydration via LazyGameShowcase */}
      <LazyGameShowcase repos={games} />
    </section>
  );
}

async function BlogWithData() {
  const posts = await getLatestLifelogPosts();
  return <BlogSection posts={posts} />;
}

export default function Home() {
  return (
    <>
      <div className="section-wrapper">
        <ProfileSection />
        <FadeInSection delay={0.1}>
          <section id="projects" className="" data-track-section="projects">
            <Suspense fallback={<HangarSkeleton />}>
              <HangarWithData />
            </Suspense>
          </section>
        </FadeInSection>
        <FadeInSection delay={0.2}>
          <section id="blog" className="" data-track-section="blog">
            <Suspense fallback={null}>
              <BlogWithData />
            </Suspense>
          </section>
        </FadeInSection>
        {/* Variação @moedas 01/12/2026: CTA no FIM do conteúdo, destino = página do produto */}
        <FadeInSection delay={0.25}>
          <section id="checklist" data-track-section="checklist">
            <ShopCtaFim />
          </section>
        </FadeInSection>
        <FadeInSection delay={0.3}>
          <section id="contact" className="" data-track-section="contact">
            {/*  Bloco perf 12/08/2026 — lazy-hydration via LazyContactForm */}
            <LazyContactForm />
          </section>
        </FadeInSection>
        {/* #31 (14/08/2026): Games no FINAL da página (Samuel, PDF 12/08) */}
        <FadeInSection delay={0.4}>
          <Suspense fallback={null}>
            <GamesWithData />
          </Suspense>
        </FadeInSection>
      </div>
    </>
  );
}
