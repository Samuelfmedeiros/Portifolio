# 📋 CHANGELOG — Portifolio Samuel

## [2026-12-04] - worker general: 57 testes novos em 4 módulos sem cobertura + 1 fix de href; gap "sem testes novos" fechado

- `fd841bd` test(profileData) contrato bilíngue PT/EN (24 testes): paridade de chave entre os dicionários de projeto, paridade posicional da timeline e das skills, faixas de ano iguais nos 2 idiomas, nenhum campo vazio, tradução real de título/descrição/cargo. Exceções versionadas em allowlist + teste anti-allowlist-morta.
- `ce75456` fix(consulting) `trim()` no link de pagamento do Stripe e do Mercado Pago: env preenchida com espaço rendia botão ativo com `href="   "` (levava a lugar nenhum). `30e8566` test(consulting) 12 testes: desabilitado sem env / env vazia / env só de espaço, href limpo e independência dos 2 caminhos (nome de env trocado silenciava um gateway inteiro sem quebrar build).
- `01d4226` test(images + deviceTier): contrato do `img()` (same-origin, guarda anti-CDN externo do caso 30/08/2026) e do `useDeviceTier` (faixas de CPU, fallback de 4 núcleos, UAs móveis reais, SSR, estabilidade do `useMemo`).
- Prova RED por mutação em todos os blocos: profileData 9/9 mutações pegadas, consulting 3/3, images 2/2, deviceTier 5/5.
- Achado de investigação descartado com medida: a suspeita de que `/Mobi|Android/i` não pegava iPhone era FALSA — a UA real do iOS contém `Mobile/15E148` e `Mobi` casa como substring. A tentativa de "fix" no hook foi revertida; nenhuma mudança de produção além do trim.
- Verificação: tsc --noEmit 0 erro · eslint limpo nos 4 arquivos · 57/57 nos arquivos novos · 48/48 nos componentes afetados (BlackHoleVortex, GameShowcase, staticProjects).
- Fora do escopo deste repo: o juiz multimodal do loop falhou com HTTP 503/429 do gemini (infra), não é débito de código.

## [2026-11-27] - worker ui: linha azul solta no hero curada + contraste AA do CTA; 3 commits + 1 falso positivo provado

- `27f9075` fix(ui) path 4 do `CircuitLines` (único sem `opacity`/`strokeDasharray`) — linha sólida na borda direita inferior.
- `f645cf6` test(ui) contrato de baixa opacidade + tracejado dos 4 paths (`ProfileSection.circuit-lines.test.tsx`), RED→GREEN provado.
- `73f1f30` fix(ui) contraste AA do botão "Ver Projetos" no tema light: medido **4.32:1** no browser real (o axe-core não pega porque o fundo é gradiente). Token novo `--accent-readable` em `globals.css` (dark mantém; light = `color-mix` 80% do accent com slate) → **5.22:1**.
- `70dc20b` test(a11y) `tests/a11y-hero-contrast.spec.ts` mede o contraste in-page nos 2 temas sem fixar cor, com prova RED→GREEN.
- TypeWriter ("Desenvolvedor…") medido 6.22:1 (light) / 7.69:1 (dark) — o achado multimodal era falso positivo de frame de animação, fica coberto pelo teste.
- Verificação: build rc=0 · spec nova 2 passed · a11y-contrast-region 2 passed (0 violações) · visual.spec 4 baselines fullPage passed sem regenerar.
- Push `github` ok; bare local bloqueado pelo repo-guard (pendência registrada).
- Pitfall: Tailwind 4 devolve `oklab()` no `computedStyle`; parser só-`rgb()` mede preto e gerou 13 falsos positivos no dark.

## [2026-11-11] - 6 commits: AutoAdsScript no MonetizationProvider + botão de consentimento Aceitar/Accept; push github+origin ok

- `bec7692` AutoAdsScript dentro do provider com teste de regressão; `cab278d` botão de consentimento com rótulo localizado.
- `801d389`/`1ab0cbd` WIP da branch `fix/i18n-test-e-loop-junk` (CV + prova de deploy FDE); `b4e7144` residual da campanha Roger.
- `master` 0/0 nos 2 remotes antes da rodada; push FF em `github` (GitHub) e `origin` (bare local).

## [2026-11-09] - 4 commits em master (PR #113 + a11y + ci); push github ok; origin bare pendente

- `9305d01a` fix de texto, `652cf071` ci dependabot, `b7315329` Merge PR #113, `fc42c228` bump @applitools.
- master 0/0 com github; origin (bare) 18 commits atrás (hook rejeita merge).

## [2026-11-06] - 3 commits de teste (i18n + a11y) fora do master; master 0/0; push github+origin ok

- `c414076` test(a11y) cura timeout e falso positivo de contraste; `d096c54` test(i18n) contrato real do módulo; `5bf27b0` test vitest JSON.
- master `ab305b0` 0/0 com github e origin; doc em worktree, push fast-forward nos dois.

## [2026-11-05] - 2 commits: perf(analytics) beacons após load + merge dependabot setup-node; push github+origin ok

- `7f54c6f` perf(analytics) `agendarAposCarga` + `d2c1115` merge do dependabot no master.
- master 0/0 com github e origin; working tree limpo.

## [2026-11-04] - 1 commit: bump dependabot actions/setup-node (branch própria, PENDING merge); push github+origin ok

- `286a1c3` chore(deps) actions/setup-node 7.0.0 → 7.1.0 em `dependabot/github_actions/actions/setup-node-7.1.0`; merge no master PENDING.
- `master` 0/0 nos 2 remotes, working tree limpo. Docs de fim de dia commitados e pushados.

## [2026-11-02] - 1 commit: bump dependabot actions/setup-python (branch propria, PENDING merge); push github+bare ok

- `1d7a9e3` chore(deps) actions/setup-python 7.0.0 → 7.1.0 em `dependabot/github_actions/actions/setup-python-7.1.0`; merge no master PENDING.
- `master` sincronizado 0/0 nos 2 remotes, working tree limpo. Docs de fim de dia commitados e pushados.

## [2026-10-31] - 4 commits: merge da campanha Roger no master + limpeza de import; push github+bare ok

- **merge** (`fc4f0d6`): `roger/portifolio-20261025-234512` integrada no `master` com 4 commits de campanha/testes do `freePort`.
- **chore** (`c2eb6e8`): import `Repo` nao usado removido de `profileData.ts`.
- Push `github` + `origin` (bare) OK. Working tree limpo.

## [2026-10-29] - 0 commits; 2 diffs de estado de loop preservados; push github ok

- 0 commits hoje. Diffs preservados: `.loop-handoff.json`, `.loop-portifolio.state.json`.
- Branch `roger/portifolio-20261025-185904` (HEAD). Push `github` OK.
- Docs de fim de dia commitados + push github.

## [2026-10-28] - 0 commits; 2 diffs de estado de loop preservados; push github ok

- 0 commits hoje. Diffs preservados: `.loop-handoff.json`, `.loop-portifolio.state.json`.
- Branch `roger/portifolio-20261025-185904`. Push `github` OK.
- Docs de fim de dia commitados + push github.

## [2026-10-27] - 2 commits: H2 invisiveis em desktop (fix) + merge do github/master; push github ok
- **fix(ui)** (`b65b087`): section headings (H2) invisiveis em desktop — `initial={false}` em vez de `whileInView opacity 0`.
- **merge** (`d79713e`): merge remote-tracking branch 'github/master' na branch roger.
- Push github OK na branch `roger/portifolio-20261025-185904`; backup (bare) nao aplicavel.

## [2026-10-26] - 0 commits; 12 diffs de estado de loop preservados; push github ok na branch roger
- **sem commit de codigo**: 12 diffs nao commitados intactos (residual de `.loop-worker-*.md` + 2 estados de loop) - nada de alheio foi comitado.
- **push**: `github` OK na branch ativa `roger/portifolio-20261025-185904` (HEAD up-to-date + doc).

## [2026-10-25] - 12 commits: cura do ERRO_IDENTIDADE_PREVIEW (reuseExistingServer off + fuser da porta) + parede de testes
- **fix(e2e)** (`a2a347a`): `reuseExistingServer: false` - fim do ERRO_IDENTIDADE_PREVIEW.
- **fix(e2e)** (`42d996c`): loop `fuser` libera a porta do preview antes do proximo start.
- **test(e2e)** (`533d5bf`, `9a9b5b2`, `84bda5b`, `a073611`, `40b493b`): webServer mata listener; guards de identidade/limpeza de porta; teste de reproducao; expectativas do config.
- **test** (`d015e72`): vitest coverage ligado para medicao.
- **test** (`f874127`, `4e049b2`, `16a8ebe`, `769d156`): asserts reais em useGsapAnimation/Terminal/Tooltip; cobertura >=50% supabase; BuyMeACoffee/GitHubSponsors.
- 12 commits na branch `roger/portifolio-20261025-185904` - push `github` OK; espelho `origin` (bare local) pendente (hook recusa merge commits).

## [2026-10-24] - 6 commits: grade so com repo curado + blog com 4 posts do LifeLog (PRs #158/#159); github sincronizado
- **fix(projects)** (`345bf45`): grade so com repo curado (topic `featured`), sem fork/skill.
- **test(e2e)** (`16d7f80`): snapshots visuais regenerados no ambiente do CI.
- **merge** (`26641ab`, PR #158): branch `fix/projetos-curados-by-topic`.
- **feat(blog)** (`1461e11`): 4 posts do LifeLog no portifolio (era 3).
- **test(e2e)** (`7a75f0b`): blog exige 4 cards (espelha `BLOG_POSTS_LIMIT`).
- **merge** (`a0b7bee`, PR #159): branch `feat/blog-4-posts`.
- 6 commits no dia - push `github` OK - HEAD master: `a0b7bee` + doc. PENDENCIA: espelho `origin` (bare local) 68 commits atras (hook de prefixo recusa merge commits).

## [2026-10-23] - 3 cards novos (Focinho, Skills Shop, SafMarket) + PR #157 merged; github sincronizado, bare local atras
- **feat** (`7f09616`): cards Focinho, Skills Shop e SafMarket.
- **perf** (`2f131a7`): capa eager nos 3 cards novos (`coverPriority`).
- **test** (`7b11027`): snapshots visuais regenerados no CI.
- **merge** (`ca58398`, PR #157): branch `feat/novos-projetos`.
- 4 commits no dia - push `github` OK - HEAD master: `ca58398`. PENDENCIA: espelho `origin` (bare local) 61 commits atras, hook acusa prefixo invalido no merge commit.

## 2026-10-17 - Beacon de medicao proprio (sem cookie) + correcoes do working tree
- **feat(medicao)** (`b8889c6`, PR #135, merge `253513c`): beacon proprio `src/lib/hit.ts` + `HitBeacon.tsx` — 1 hit por troca de rota, `sendBeacon` com fallback `fetch keepalive`, respeita DNT/GPC, sem cookie. CSP com `skills.seu.pet` no `connect-src` do `next.config.js` **e** do `vercel.json`. Endpoint `POST skills.seu.pet/api/hit` -> `200 {"ok":true}` (tabela `hits` do skills-shop, `site` em allowlist).
- **fix(tracking)**: `Navbar.tsx` media o `nav_click` depois do ramo `#hero` (clicar no home nao media); `CookieBanner.tsx`+`umami.ts` disparam pageview anonima na primeira interacao (aceitar **e** recusar) + evento `umami:ready`.
- **fix(ui)**: `Footer.tsx` + `/privacidade` + `/termos` — abas do modal escreviam no estado do Footer (as 2 paginas nao compilavam, `TS2741`); `ProfileSection.tsx` com `toFixed(2)` (origem do hydration mismatch); tag `power bi` no `ProjectModal`.
- **fix(test)**: `DownloadModal.tsx` cancela os timers no unmount (`ReferenceError: window is not defined` derrubava o `vitest run` com rc=1 mesmo com tudo verde); `first-pageview.test.ts` reescrito com `vi.resetModules()`.
- **chore(deps)**: overrides `ajv` (`@eslint/eslintrc>ajv`, `eslint>ajv`) — o `pnpm lint` quebrava com `TypeError: Cannot set properties of undefined (setting 'defaultMeta')`.
- Prova: vitest 440/440 rc=0 · build OK · Playwright 77 passed/1 skipped/0 falhas · CI do PR 9/9 e do master verde · producao `portifolio.seu.pet` 200 com **hit real registrado** (`site=portfolio`).

## 2026-10-06 - SEO: dados estruturados, verificacao e empurrao pos-deploy (indexacao Google)
- **feat(seo)**: JSON-LD (`BlogPosting` + `BreadcrumbList` em `@graph`) em toda pagina de post, montado no layout e injetado no `<head>` um unico `<script type="application/ld+json">`.
- **feat(seo)**: metas de verificacao dirigidas por env (`NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `msvalidate.01`) — sem env nao emite nada, com env o dono verifica sem novo deploy de codigo.
- **feat(seo)**: chave IndexNow em `public/` + `scripts/indexnow-submit.mjs` (envia so as URLs publicas) + workflow `seo-indexing.yml`, que roda depois do CI e valida o site por HTTP 200 antes de submeter.
- Paginas `noindex` (preview de `/ocultos/`) ficam fora do JSON-LD e do envio.
- Prova: build de producao RC=0, JSON-LD presente e parseavel nas paginas publicas, CI verde, deploy de producao com dados estruturados.

## [2026-09-20] - Dia sem commits na master (campanha Roger em voo)
- 0 commits hoje em todas as branches; `origin/master` + `bare/master` em `691207a2` (doc de 16/09).
- Campanha Roger ativa no checkout durante o dia (state + workers r2-r8); tree com 33 entradas de outra sessao - nada commitado daqui.

## 2026-10-05 - campanha pf-gate mergeada no master + lint/vitest bloqueantes no deploy
- **merge(roger)** (`eafbb21`, 02:02): campanha `pf-gate` entra no master - gate de seguranca + identidade de preview.
- **ci** (`94d096c`, 13:38, branch `fix/ci-gate-lint-test-bloqueante`): `deploy.yml` passa a tratar lint e vitest como **bloqueantes**.
- Master ja sincronizada com `origin` e com o bare (ahead/behind 0/0). A branch de CI **ainda nao foi mergeada**.
- Working tree com 8 entradas antigas (estados `.loop-*`, `.loop-handoff.json`) - nada alheio commitado.
- Push bare+origin OK; HEAD master `eafbb21`.
## 2026-09-16 — Capas: fallback + geracao automatica + watchdog

- **Fallback de capa no card** (`src/lib/coverFallback.ts` + `ProjectCoverFallback.tsx`):
  projeto sem `imageUrl` deixa de cair em gradiente com nome em texto puro e passa
  a renderizar capa real (monograma + aneis neon) derivada do nome — hash FNV-1a,
  estavel entre renders, accent extraido do gradiente do card.
- **Geracao automatica** (`scripts/portfolio-covers-autogen.py`, cron 6h): repo novo
  sem capa ganha capa (Worker FLUX, 1280x720, arte abstrata dark+neon sem texto) e PR.
- **Watchdog** (`scripts/portfolio-covers-watchdog.py`, cron 30min): confere as capas
  em producao (200 + content-type de imagem + corpo > 5KB, pega o "200 com 0 byte") e
  avisa nos grupos Notificacoes e Portifolio; silencioso quando tudo ok.
- **Guard e2e** (`scripts/portfolio-covers-guard.py`): falha se algum card ficar pelado.
- Testes: 12 unit + 5 de componente; suite 375/375; build ok.

## [2026-09-16 fim de dia] - jogos restaurados, SRI, VRT renovada e capas com fallback/autogen/watchdog
- **fix(games)** (`660b155`): restaura HTML dos 5 jogos (base64 commitado no PR #107).
- **test(e2e)** (`606c74e`, `64d1c01`): baseline VRT do CI + webServer do Playwright no TEST_BASE_URL local.
- **feat(projects)** (`7bbb48b` PR #109, `ccb207d` PR #110): capas roger-mlops/roger-loop + fallback de capa no card.
- **fix(security)** (`43f87ec`): bandit B324 em `scripts/validate-cv.py` (MD5 -> SHA-256).
- **pendente**: `docs/csp-exception-adr` (`d263aea`) sem merge.
- 15 commits no master - push origin+bare OK - HEAD master: `f67b8c6`.

## [2026-09-16] — capas dos cards roger-mlops/roger-loop (PR #109) + guarda CSP do beacon
- **feat(projects)** (`7bbb48b`): `roger-mlops` e `roger-loop` entravam pela API do GitHub sem `imageUrl` e caiam no fallback gradiente+nome (card sem capa em producao). Capas 1280x720 WEBP no padrao da serie viva (FLUX Worker, dark+neon, sem wordmark queimado) + catalogo estatico id 999011/999012 + i18n PT/EN. Guarda de regressao cobre capa em disco, magic bytes WEBP e i18n nos 2 idiomas.
- **test(csp)** (`abad4a4`): `csp-cloudflare-beacon.test.ts` lia o COMENTARIO da CSP em vez da diretiva e falhava no master desde o PR #106; agora filtra comentarios e assere que a linha e a diretiva.
- vitest 358 passed · build OK · E2E 65 passed/1 skipped · CI 10/10 · evidencia visual desktop+mobile.

## [2026-09-15] - excecao CSP unsafe-inline documentada (Cerberus 15/09) — branch pendente de merge
- **docs(csp)** (`0cab79d`, branch `docs/csp-exception-adr`): excecao `unsafe-inline` justificada no ADR + `script-src` igual ao vercel.json (sem `unsafe-eval`).
- 0 commits no master · push origin+bare OK (master inalterado em `0366c75`).

## [2026-09-14] - CORS same-origin no dominio custom (PR #104) + feed EN deterministico (PR #103)
- **fix(cors)** (`0b9f0a5`, PR #104 merge `b1af93c`): rotas same-origin pra API do portifolio e pro tracker do Umami — conserta contato/CV/tracking em portifolio.seu.pet (allow_origins literal nao cobria o dominio; proxy com allowlist fechada e decode em loop anti-`../`).
- **wip(ronda)** (`8fc03a4`, PR #103 merge `98688f1`): cura do feed EN + build deterministico do RSS.
- 4 commits no dia (2 merges de PR) · push origin+bare OK · HEAD master: `b1af93c`.

## [2026-09-13] - gates de CI no master + fix LGPD do CV
- **fix(security)** (`527f4c6`): fecha o bypass do guard de PDFs diretos do CV - download so via `/api/download-cv` (consent + rate limit + log LGPD).
- **ci(e2e)** (`350f5ff`, PR #99, merge `a57e416`): gate impede spec com default de base URL apontando pra producao.
- **test(e2e)** (`305b405`, PR #98 merge `f67bfca`): spec anti-bypass usa o webServer da branch, nao a producao.
- **fix(a11y)** (`6982063`): cookie banner fora de landmark + CTA ilegivel (visitante novo) - branch `fix/cookiebanner-a11y`.
- **chore(roger)** (`b51589a`): residual da campanha na `feat/resume-tailor-v5-9router`.
- 8 commits no dia - push origin+bare OK - HEAD master: `a57e416` (antes do doc).

## [2026-09-12] — Dependabot zerada (squash via SSH) + a11y AA + Playwright 1.63
- **chore(deps)** (`182dbf1` #85, `180c688` #86, `413bde6` #87, `4d33a02` #88): actions bump — merges via **squash com SSH** porque o token OAuth do gh nao tem escopo `workflow` (403 em PR que toca `.github/`). Fila Dependabot ZERADA.
- **feat(a11y)** (`aa17075` PR #95): contraste AA (botao WhatsApp, link de repo dos games, accent do RSS no dark 3.36:1 -> AA) + landmark do layout; specs axe sem `networkidle` (flake de 30s sob carga). Secoes "12/09 — Ronda Autonomia" no AGENTS.md.
- **test(deps)** (`d6bbc63` PR #97): Playwright alinhado em 1.63 (substitui #90/#93); headless_shell 1243.
- **feat(resume-tailor) V5** (`4e12e77`, na branch `feat/resume-tailor-v5-9router`): SSE colado do 9router + E2E com IP por tentativa; docs da sessao na propria branch (`d462577`, `3a957d2`). Merge/deploy = decisao do Samuel.
- 16 commits na master hoje · master local realinhada por FF · push origin+bare OK · HEAD master: `d6bbc63`

## [2026-09-10] — fix cache-bust do tracker Umami
- **fix(umami)** (`a07a6e9`): cache-bust `?v=2` no URL do script.js do tracker — script.js immutable servia versão velha
- 1 commit no dia · HEAD: `a07a6e9`

## [2026-09-09] — dependabot deps-dev integrado (PRs #74-#82)
- **deps-dev** (dependabot): 9 PRs — vercel 58.9.0→59.11.7, eslint-config-next 16.3.0→16.3.4, user-event 14.6.3→14.6.7, netlify-cli 27.1.1→27.5.0, @vitejs/plugin-react 6.1.1, testing-library/react 16.3.3, vitest 5.0.0, framer-motion 13.2.0, mercadopago 3.6.0
- merge local (934584e) + merges GitHub (#75/#77/#78) · push bare+origin OK · HEAD: `8e2367e`, jest-dom 7.0.1 (+ action setup-python v7)

## [2026-09-07] — CV security: bloqueio de PDFs diretos + rule propagation
- **security(cv)** (`f7ecbbf`): proxy.ts (Next 16) 404 nos PDFs diretos do CV — download só via /api/download-cv (consent + rate limit + log LGPD)
- **security** (`92ed8cd`): regra opengrep cv-file-serve-route (scanner semanal cobre runtime)
- 2 commits no dia · push bare OK · HEAD: `92ed8cd`

## [2026-09-08] — dia leve (sem commits)
- 0 commits de código hoje (último: `1a0a14a` 05/09); rotina fim-de-dia docs
- working tree dirty de outros agentes não commitada de propósito (findings, artifacts test-loop, plans resume-tailor, brandColors.test.ts, output/, playwright-report)
- push bare+origin OK

## [2026-09-05] — Revert V5 (resume-tailor) via merge + fix copyright footer

## [2026-09-05] — Revert V5 (resume-tailor) via merge + fix copyright footer
- **merge**: Revert "Merge PR #72" commitado 03:55 na outra maquina (4dd1a99) — V5 resume-tailor desfeito (route/components/lib removidos); merge local sem conflitos
- **fix(ui)** (`ec2fc76`): copyright duplicado no footer — dicionario ja tem © via JSX Footer (feat #31)
- Merge testado: home 200 · tsc sem erros nos arquivos commitados
- 3 commits no dia · push bare+origin OK · HEAD: `1a0a14a`
## [2026-08-30] — i18n parity + VRT estabilizado + same-origin + mission-clock reducedMotion
- **fix(i18n)**: localiza todos componentes visíveis PT/EN + testes paridade + scanner estático i18n-audit (`2efd21f`, `5f2e1cd`)
- **fix(ui)**: nome do projeto maior, bold, cor accent + imagens same-origin (`98dd619`); CSP permite img.seu.pet em img-src (`665eebb`); same-origin images após revert CDN + teste (`02465ec`); remove dead code img.seu.pet do img-src (same-origin consolidado) (`215acd5`)
- **fix(vrt)**: MissionClock reducedMotion desliga setInterval (fullPage timeout) (`60e3b18`); pausa vídeo DogWalk antes do fullPage (`1eba20f`); regenera snapshots contra build atual (`5e9d626`, `0b531ef`, `cd8c9f3`)
- **chore(qa)**: audit findings 30/08 (i18n parity + VRT + same-origin validated) (`815389c`) · docs(agents) estado atual pós-push (`ccbcbc4`)
- 13 commits · push origin OK (bare ⚠️ 3 unresolved deltas) · HEAD: `ccbcbc4`

## [2026-08-28] — Capas PIL dos projetos + security emails
- **feat(projects)**: capas PIL 1280×720 para DogWalk/Arachne/Portifólio/LifeLog (`ec33a5e`) — fix `seu.pet.gif` quebrado → `seu.pet.webp`
- **security**: escape HTML nos emails contact-notify + download-cv (`d0eb5b0`); rate limit no download-cv + security.txt (`2049a51`)
- **docs**: capas PIL + pipeline 3 posts lifelog (`8862c5e`)
- 4 commits · push bare+origin OK · HEAD: `8862c5e`

## [2026-08-13] — CI notificação Telegram com subject + docs semanais

- **chore**: notificação de CI/deploy no Telegram agora inclui subject do commit + arquivos alterados (`b375ccb`)
- **docs**: auto-update semanal (`d8b22ad`) · findings bug-hunter 12-13/08 versionados (`aea6d7e`) · estado atual HEAD 12/08 (`72ff9f0`)
- 4 commits · push bare+origin OK · HEAD: `b375ccb`

## [2026-08-12] — Perf lazy-hydration + a11y contraste AA + snapshots CI

### 🚀 Performance
- lazy-hydration abaixo do fold (GameShowcase + ContactForm) via next/dynamic ssr:false + IntersectionObserver — reduz TBT/bootup sem CLS (`427413e`)

### 🔧 Fixes
- a11y contraste AA: WhatsApp light #128c7e→#0f766e (4.13→5.47), RSS accent + yellow-800 badge (`2b0985b`, `598f083`, `09836aa`)
- e2e: snapshots visuais no CI + scroll progressivo/hidratação lazy antes do snapshot (`2ec0cef`, `d28e1e0`, `cadc2dc`)

15 commits · push bare+origin OK · HEAD: `2ec0cef`

## [2026-08-12] — Perf lazy-hydration + a11y AA round 2 + hydration fix

### 🚀 Performance
- **lazy-hydration** GameShowcase/ContactForm (next/dynamic + IntersectionObserver, TBT reduzido sem CLS)

### ♿ Acessibilidade
- Contraste AA (WhatsApp #0f766e, blog accent, badges, opacidades) + touch targets + link underline

### 🔧 Fixes
- Hydration mismatch React #418 (tema/CookieBanner/modais)

### 🧪 Testes
- Snapshots visuais CI + espera de hidratação lazy; 239+ testes

15 commits · push bare+origin OK · HEAD: `2ec0cef`

## [2026-08-11] — CV ATS 98.8/100 + hydration fix #418 + vulns 61→2

### 🚀 Features
- **CVs ATS-friendly PT/EN**: corrige cópia EN=PT literal, fontes de verdade md + gerador/validador; ats-score 96/100 (`118bd26`, `100b5d6`)
- **CV+site alinhados**: links Site/GitHub + 5 keywords reais (98.8/100), profileData sincronizado (Supabase→PG/Stripe/Pages, Hitss, TRT, pós-graduação) (`896f629`)

### 🔧 Fixes
- **hydration #418**: LanguageProvider pt determinístico, locale real pós-mount (`a94ca22`) + baselines visuais atualizados (`20193c7`)
- **Umami LGPD**: carrega no boot quando consentimento aceito (`6f59c6d`)
- **vulns 61→2**: overrides pnpm (ajv, smol-toml, once, esbuild) (`327d326`)

### 🧪 Testes
- Anti-regressão PDFs PT/EN distintos + plano ATS documentado (`a01c22d`)

### 🔒 Segurança
- gitleaks+bandit+opengrep scan (`8cfa843`)

16 commits · push bare+origin OK · HEAD: `f058c95`
- **fix(e2e)**: CI vermelho — snapshots + contraste a11y light + TypeWriter prefers-reduced-motion (`045d0bb`); ci(e2e) workflow_dispatch update_snapshots (`f058c95`)

## [2026-08-09] — RSS/LifeLog fixes + i18n audit + vulns

### 📡 RSS / ISR (LifeLog)
- Sort por `pubDate` desc no parser — ordem estável dos 3 posts
- Filtra posts EN durante o parse + `MAX_POSTS 30` — só posts PT recentes
- Remove `force-cache` do fetch — posts novos refletem no ISR
- ISR `revalidate: 30min` na página — posts novos do LifeLog refletem

### 🧪 Testes / Limpeza
- Report do i18n audit agrupado por componente — output legível
- Gitignore tmp + findings audit 09/08; remove arquivos tmp commitados por engano
- `pnpm update` — 61 vulns (1C/43H) → 6 (0C/2H devDeps)
- Revert melhorias região projetos (filtro/modal/i18n) — não aprovado

**20 commits · HEAD: `23322b8` ✅ push bare+origin**

## [2026-08-07] — i18n 100% + CV locale-aware + auditoria CI
### 🌐 i18n
- Locale por origem (navigator.language): pt-BR/pt-PT → PT, outro → EN; não restaura último salvo
- Zero PT hardcoded visível: Terminal (time/date/uptime/neofetch/fix/matrix/sudo/run/ls/exit/whois/holofote/lights_out), ProfileSection, Footer aria/tracking, PalettePicker, ContactForm, SupportButton (modal Pix), games label, UnifiedProfile skills
- **Auditoria CI**: teste falha se achar texto PT hardcoded fora de t() — varre JSX text + aria/placeholder/title em 14 componentes
### 📄 CV
- Download segue o locale: EN → Samuel_Andrade_Resume_2026.pdf, PT → Samuel_Andrade_2026.pdf
- 17 commits · push bare+origin OK

## [2026-08-06] — Bug Hunter + i18n Terminal completo

### 🐛 Bug Hunter
- **Auditoria de render SPA**: verifica se componentes React montaram corretamente no Portifólio (Next.js)

### 🌐 i18n
- **Terminal completo**: `terminal.help` agora usa `t()` — 26 comandos traduzíveis PT/EN, último reduto de PT hardcoded eliminado

**8 commits · HEAD: `ff41895` ✅ push bare+origin**

## [2026-08-05] — VRT + CV Privacy Fix

### 🧪 Testes
- **VRT Playwright**: `toHaveScreenshot` adicionado para 4 seções principais (home, projetos, games, contato)

### 🔒 Privacy
- **CV fix**: endereço completo e CEP removidos — fica apenas "Brasília-DF" (regenerado do DOCX fonte em F:\)

**4 commits · HEAD: `1aa9c44` ✅ push bare+origin**
## [2026-09-22] - Fim de dia automático: documentação de sessão

## [2026-09-28] - dia sem commits; rotina documental
- 0 commits de codigo; working tree com 8 arquivos .loop-* untracked de outra sessao (intactos).

## [2026-10-02] - coverage-v8 habilitado como devDependency
- test (`8c2854f`): `@vitest/coverage-v8` habilitado como devDependency.
- 1 commit na branch de trabalho; push bare+origin OK.
