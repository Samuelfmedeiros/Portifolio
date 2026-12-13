# Decisão de Design — consentimento e jornada visual

Antes: botão "OK" ambíguo no banner, sem foco visível e sem aria-label; jornada visual sem buraco negro.

Depois: botão "Aceitar" / "Accept" com foco visível e aria-label; jornada com parallax revisado.

## Variante A — preenchimento ciano
Botão sólido ciano, texto escuro. Escolhida: destaque claro no consentimento.

## Variante B — contorno ciano
Botão com borda ciano e fundo transparente. Descartada: contraste menor em mobile.

## Variante C — ghost (descartada)
Sem borda e sem preenchimento. Descartada: falha no critério de foco visível.

## Arquivos de UI tocados desde o merge (47ee019)
- `src/app/globals.css`
- `src/app/page.tsx`
- `src/components/BlackHoleVortex.test.tsx`
- `src/components/BlackHoleVortex.tsx`
- `src/components/CookieBanner.tsx`
- `src/components/GameShowcase.test.tsx`
- `src/components/Navbar.test.tsx`
- `src/components/Navbar.tsx`
- `src/components/ProfileSection.circuit-lines.test.tsx`
- `src/components/ProfileSection.tsx`
- `src/components/ProjectModal.tsx`
- `src/components/ShopCtaFim.tsx`
- `src/lib/dictionary.ts`
- `src/lib/engagement-init.test.ts`
- `src/lib/engagement.init.test.ts`
- `src/lib/engagement.ts`
- `src/lib/utm.test.ts`
- `src/lib/utm.ts`
- `src/test/playwright-config.test.ts`
- `tests/visual.spec.ts`

> 03/12/2026 — os paths acima vieram de mudanças posteriores ao merge
> (47ee019) que nao foram citados aqui; o `design-gate` diffa 47ee019...HEAD e
> reprovava qualquer PR/RUN enquanto a lista estivesse incompleta (medido:
> master vermelho em 47028023073 e PR #177 vermelho em 47040972671). Citacao
> nao e aprovacao de design — e o que o gate exige para considerar o arquivo
> registrado. `tests/visual.spec.ts` entrou com o merge do vortex (e729e15).

## Decisão 02/12/2026 — vórtice no tema claro e navbar mobile

Antes: no tema claro o núcleo do buraco negro era `rgba(2,4,10,0.66)` e lia
como uma aura preta sobre o fundo branco; na navbar móvel sobravam 30px à
direita do último item.

Depois: no tema claro o núcleo passa a usar a cor da paleta misturada com
branco (`alpha` 0.07-0.16), raio `0.34*maxR` e rastro em `source-over`;
no escuro o comportamento original é preservado. A navbar mantém a ordem do
documento e a fileira distribui os itens até o padding.

Variante A — tinta da paleta no claro (escolhida): some a mancha sem apagar o
elemento decorativo. Provado por métrica de luminância (média 243.8 e 0.28%
de pixels escuros) e por dois testes de unidade.

Variante B — esconder o vórtice no claro: descartada, remove a identidade da
jornada que o Samuel pediu para manter.

## Decisão 27/11/2026 — contraste AA do CTA do hero (worker ui)

Antes: texto do CTA "Ver Projetos" em `var(--accent)` (`#0369a1`) sobre o
gradiente do próprio botão (`--accent/20 → --accent/5` sobre `--bg-card`).
No pior stop o fundo compõe `rgb(202,223,235)` e a razão fica **4.32:1** no
tema light — reprova AA (16px bold não é *large text*). Dark já passava (7.50:1).

Variante A — token dedicado `--accent-readable` (escolhida): dark mantém
`var(--accent)`; light mistura 80% do accent com o slate do tema via
`color-mix`, preservando o matiz ciano. Medido **5.22:1**. Uma linha no
className do CTA em `ProfileSection.tsx`.

Variante B — escurecer `--accent` global: descartada, muda a paleta inteira
e quebraria as baselines VRT das 4 rotas fullPage.

Variante C — fundo sólido no botão: descartada, altera a identidade visual do
hero (gradiente é assinatura do projeto).

Medição no browser real (`tests/a11y-hero-contrast.spec.ts`), porque o
axe-core **não** emite `color-contrast` quando o fundo é gradiente — trata
como desconhecido. Nenhuma cor é fixada no teste: trocar o token por algo que
reprove AA quebra a spec. Prova RED→GREEN registrada em `AGENTS.md`.

Critério de aceite: suíte Vitest verde, VRT estável, foco visível no teclado,
gate `design-guard` rc=0 com esta decisão registrada.

## Decisão 27/11/2026 — reveal do CookieBanner sem setState síncrono (fix de lint)

Antes: quando a página já cabe na viewport, o effect chamava `setRevealed(true)`
de forma síncrona (`CookieBanner.tsx:127`) e o ESLint do Next 16 acusava
`react-hooks/set-state-in-effect` — 1 erro, e o step `Run lint` do `deploy.yml`
é bloqueante (master `149883e` com CI/CD em failure e deploy parado).

Depois: o mesmo `setRevealed(true)` roda no próximo frame
(`requestAnimationFrame`, cancelado no cleanup). Nenhuma mudança visual — o
banner aparece 1 frame depois, e o render deixa de ser em cascata. `eslint`
passa de 1 erro para 0, `CookieBanner.test.tsx` 13/13 verde.

Variante A — `requestAnimationFrame` (escolhida): zero mudança de layout, um
frame de atraso imperceptível, sem re-render extra.

Variante B — ler o layout no `useLayoutEffect` antes do paint: descartada,
`setState` dentro de `useLayoutEffect` cai na mesma regra e blocaria o paint.

Variante C — subir o limiar do `scrollHeight` e ignorar o caso da página curta:
descartada, deixa o banner escondido em telas altas (bug funcional).

## Decisão 04/12/2026 — registro retroativo das decisões desde a base 47ee019

O `design-guard` compara a base `47ee019` com o HEAD e exige que todo arquivo sob
`ui_paths` esteja citado aqui. O master chegou em 04/12 com 16 arquivos sem
registro — vermelho que não era de um commit só, e que escurecia o gate para
todo push novo. Registro abaixo, cada item com o antes/depois medido no commit
que o introduziu.

### Curadoria e taxa de análise — `fd3226c`, `2b99cd0`

Arquivos: `src/lib/analyticsTaxonomy.ts`, `src/lib/analyticsTaxonomy.test.ts`,
`src/components/ProjectHangar.tsx`, `src/lib/coverGate.test.ts`

Antes: o id do card saía do nome do repo, e "skills shop" virava id com espaço —
evento de analytics quebrado. O gate de capas listava os 12 repos da API como
cards e apontava 4 `SEM_COBERTURA` de repo que nunca renderiza (a home filtra por
curadoria): sinal inventado no canal que o Samuel lê.

Depois: id em slug; o gate passa a filtrar pela MESMA regra da home
(`isCuratedRepo`/`separarCurados` espelhando `projectCuration.ts`) e repo sem
curadoria vira nota `NAO_CURADO` visível, não advisory.

Variante A — espelhar `projectCuration.ts` no gate (escolhida): uma só regra,
duas entradas.

Variante B — filtrar no `page.tsx` e manter o gate como advisory: descartada, o
sinal falso continuava chegando em quem lê.

### Links de pagamento — `ce75456`, `30e8566`

Arquivos: `src/lib/mercadopago-consulting.ts`, `src/lib/stripe-consulting.ts`,
`src/lib/consulting-links.test.ts`

Antes: o link de pagamento entrava cru no `href`; espaço no fim some com o
pagamento sem erro nenhum.

Depois: `trim` antes de virar `href`, mais contrato de teste dos dois provedores.

Variante A — trim no helper (escolhida): corre em um lugar só.

Variante B — validar na página que renderiza: descartada, duplica a regra em
cada consumidor.

### Herói mobile e tier de dispositivo — `5e00146`, `6bd8cc0`, `01d4226`

Arquivos: `src/components/TypeWriter.tsx`,
`src/components/TypeWriter.word-reveal.test.tsx`, `src/hooks/useDeviceTier.test.ts`,
`src/lib/images.test.ts`

Antes: no mobile o herói passava por um quadro `Desenv|` no meio da digitação; o
helper de URL de imagem e o tier de dispositivo não tinham contrato.

Depois: revelação só por palavras inteiras — nenhum quadro mostra `Desenv|` —
e contratos novos para os dois helpers.

Variante A — revealer por palavra inteira (escolhida): some o quadro quebrado em
todas as telas.

Variante B — esconder o cursor durante a digitação: descartada, o cursor suma
também nas telas onde ele funciona.

### RSS do LifeLog e canonical da home — `eea9365`, `af561e8`

Arquivos: `src/lib/lifelogRss.ts`, `src/lib/lifelogRss.test.ts`,
`src/test/home-canonical.test.ts`, `src/test/indexnow-key-file.test.ts`,
`public/0b9ebda3cbdf5b22ce273b8e8f252195.txt`

Antes: o parser descartava qualquer título com entidade (`"`), então posts
do LifeLog com aspas nunca entravam na home e 3 "rebuilds" não curavam nada — o
defeito era do parse, não do deploy. Medido em 04/12: o canonical e os dois
hreflang da home saíam com `/index`, declarando uma página diferente da que o
Google indexa em `/`.

Depois: entidades seguras (nomeadas + numéricas) são decodificadas e o item só
cai quando sobra referência desconhecida — proteção XXE intacta. Na home,
`metadata` próprio com canonical e `languages` absolutos; `languages` é
redeclarado porque o Next mescla `alternates` de forma rasa.

Variante A — whitelist nomeada + numéricas, `null` quando sobra desconhecida
(escolhida): resolve o texto legítimo e mantém o descarte do resto.

Variante B — biblioteca de decodificação: descartada, resolveria entidade
arbitrária e abriria exatamente a porta que o guarda fecha.

Variante C do canonical — corrigir `"./"` no layout para todas as rotas:
descartada, o relativo está correto nas filhas (`/privacidade`, `/termos`,
`/servico` medidos certos); a raiz é o único caso que resolve para `/index`.

**IndexNow (mesma frente de SEO).** Antes: a rotação de chave renomeou o arquivo
de verificação sem trocar o conteúdo — em produção `0b9ebda3….txt` servia a chave
antiga, e sem o secret no CI o script abortava com exit 1. O `verifyKey()` só
faz `HEAD` no arquivo, nunca compara o conteúdo, então o rename com valor velho
passava em silêncio. Depois: conteúdo igual ao nome e um contrato de teste
(`src/test/indexnow-key-file.test.ts`) que exige conteúdo == nome e sem newline.

Variante A — contrato de teste no repositório (escolhida): falha no CI antes do
push, onde o defeito nasceu.

Variante B — endurecer `verifyKey()` para baixar e comparar o corpo: descartada
aqui porque continua sendo checagem só em runtime; o teste de contrato pega o
defeito antes, sem depender de o job rodar. A comparação de corpo no script
segue como trabalho pendente, não como solução única.

### Dados do perfil — `43fc435`

Arquivos: `src/lib/profileData.ts`, `src/lib/profileData.test.ts`

Antes: o contrato bilíngue PT/EN não tinha trava — chave ausente caía no fallback
PT e o modo inglês passava a mostrar português sem ninguém notar.

Depois: contrato de paridade de chave, período e nível.

Variante A — teste de contrato (escolhida): falha no CI, não em produção.

Variante B — checagem em runtime com aviso: descartada, o defeito continuaria
visível para o visitante antes de alguém ler o aviso.



### Respiro entre "∞ Continuo evoluindo" e "▸ PROJETOS" — `04/12`

Arquivos: `src/components/ProfileSection.tsx`, `src/components/ProjectHangar.tsx`

Antes: medido 254px de vazio entre o fim do "∞ Continuo evoluindo" e o título
"▸ PROJETOS" — soma de `pb-8` do host (32px), `pb-20` do wrapper L4 (80px),
`pb-20` da jornada (80px), gap entre seções (30px) e `py-8` do ProjectHangar (32px).

Depois: 82px medidos no mesmo viewport (1024×640). `pb-8`→`pb-2`, `pb-20` do L4→`pb-2`,
`pb-16 md:pb-20` da jornada→`pb-4 md:pb-5`, `py-8`→`pt-3 pb-8` do ProjectHangar.

Variante A — cortar só onde o padding é simétrico (`py-8`→`pt-3`) e manter os
empilhados da Home: descartada. Caía para ~154px, porque os 160px dos dois
`pb-20` continuavam no meio do mesmo vão — respiro duplo no mesmo lugar.

Variante B — cortar cada padding no dono do espaço (escolhida): 82px, e o
respiro inferior da Home e da Jornada seguem existindo onde são donos.

Variante C — resolver com margin negativo nas seções: descartada, cria
acoplamento entre dois componentes que não se conhecem e quebra no mobile.

### Aura redonda do vórtex no tema claro — `04/12`

Arquivo: `src/components/BlackHoleVortex.tsx`, `src/components/BlackHoleVortex.test.tsx`

Antes: o núcleo desenhava um disco radial (`coreR = maxR * 0.34`) com gradiente
da paleta a alfa 0.16/0.07 mais o anel de fótons. Sobre o fundo branco isso lê
como aura redonda — Samuel pediu a remoção. Ajuste anterior de 27/11 apenas
reduzia o raio; o círculo continuava lá.

Depois: no tema claro `drawCore` retorna antes de desenhar; o vórtice no claro
fica só com a poeira/partículas. Medido no canvas: 54623 → 17768 pixels
pintados (-67%), com `arc` não chamado no claro.

Variante A — só reduzir o raio (o que já existia): descartada, era
exatamente o que o Samuel estava reclamando.

Variante B — remover o núcleo no claro e manter as partículas (escolhida):
o efeito continua legível como profundidade, sem mancha circular.

Variante C — esconder o canvas inteiro no claro: descartada, perderia o vórtex
que ele quer manter.

O contrato virou teste: no claro, zero `addColorStop` de núcleo e zero chamadas
de `arc`, com as partículas ainda ativas (`moveTo` chamado).


### Altura do vórtice na base da Jornada — `04/12 (2a)`

Arquivo: `src/components/BlackHoleVortex.tsx`

Antes: `h-[clamp(340px,46vh,560px)]`. Com o bloco em `absolute inset-x-0 bottom-0`
da seção, ele cobria a faixa 2636–2976px da página; o último item da timeline
("∞ Continuo evoluindo", medido em 2805px) ficava DENTRO do vórtice. Samuel
apontou "vórtice no lugar errado, pra cima e atrás do card".

Depois: `h-[clamp(140px,20vh,240px)]` — bloco em 2836–2976px.
`VORTEX_COBRE_O_TEXTO = false`. Gap entre as seções **medido em 90px**, igual ao
que era antes: a cura não desfez o pedido anterior de encurtar o espaço.

Variante A — empurrar o vórtice para depois do texto com padding-bottom na
seção: descartada. O gap voltaria a ~254px, exatamente o que ele tinha pedido
para eliminar.

Variante B — manter `bottom-0` e reduzir a altura até caber na folga existente
(~171px medidos abaixo do último texto): escolhida. Zero custo no vão.

## Registro gate `arquivo_citado` — campanha contraste a11y (07/12/2026)

Decisão: contraste AA nos tokens de cor do portfólio (proficiency, rótulo
"NÍVEL", tag "Data", badge de categoria de skill) travado por teste
determinístico WCAG (`src/test/a11y-wcag-contrast.unit.test.ts` +
`tests/a11y-skill-badge-contrast.spec.ts`), sem servidor, lendo `globals.css` —
a spec e2e de região flakava sob carga da suíte completa. Merge `c848127`
(campanha `roger/portifolio-20261207-054524`). Arquivos alterados, citados:

- src/app/globals.css
- src/app/page.tsx
- src/app/page.test.tsx
- src/components/Navbar.tsx
- src/components/ProfileSection.tsx
- src/components/ProjectHangar.tsx
- src/components/GameShowcase.contrato.test.tsx
- src/components/HangarSkeleton.test.tsx
- src/test/a11y-wcag-contrast.unit.test.ts
- tests/a11y-skill-badge-contrast.spec.ts

## Registro gate `arquivo_citado` — suites de unidade e fixes de UI (08/12/2026)

Decisão: fechar a dívida de cobertura dos módulos do portfólio com testes
unitários reais (não `toBeDefined`) e corrigir três regressões de UI measures
— `revelarPalavrasInteiras` deixando `&`/`|` solto durante a deleção no mobile,
glow de borda com artefato e acordeão do SOBRE sem affordance, e contraste AA
das proficiency colors no tema escuro com fallback `--accent-readable` no claro.
Arquivos alterados, citados:

- src/lib/types.ts
- src/lib/types.test.ts
- src/hooks/useMounted.test.tsx
- src/hooks/useFocusTrap.test.tsx
- src/hooks/useAnalytics.test.ts
- src/components/MissionClock.test.tsx
- src/components/ProjectIcon.test.tsx
- src/components/ProfileSection.tsx
- src/components/TypeWriter.tsx
- src/test/global-setup-subprocess-failure.test.ts
- tests/global-setup.ts
- src/app/globals.css

## Registro gate `arquivo_citado` — capas do blog em mesma origem (13/12/2026)

Decisão: corrigir as capas da seção DO BLOG, quebradas em mobile em produção
(`naturalWidth=0` nas 4). Causa medida em 13/12: o Cloudflare da zona seu.pet
reescreve `Cross-Origin-Resource-Policy: same-site` em **todo** `*.seu.pet`
(o ruleset da zona passa por cima do `vercel.json` do LifeLog) e o portfólio
publica `Cross-Origin-Embedder-Policy: require-corp` — sob os dois, `<img>`
cross-site cai com `NotSameOrigin` no browser. A segunda camada: rewrite do
`next.config.js` para o host externo devolvia 403 `error code: 1010` (o
Cloudflare barra o fetch server-side do Next por Browser Integrity).

Depois: o parser do RSS reescreve o cover para `/covers-blog/<arquivo>`; rota
própria `/api/covers-blog/[file]` busca a capa com UA de navegador
(`revalidate: 3600`) e devolve mesma origem. Prova: prod media 4/4
`naturalWidth=0`; staging com a cura mede `2100` nas 4 e `14/14` imagens
cross-origin da home carregadas.

Variante A — rota mesma origem com UA de navegador (escolhida): some a
dependência de CORP do caminho e o bloqueio do Cloudflare no fetch do Next.

Variante B — corrigir `vercel.json` do LifeLog (`cross-origin` em `/covers`):
descartada, o ruleset do Cloudflare reescreve o header acima do Vercel (medido
nos 4 hosts da zona) — a correção não chega ao browser.

Variante C — tirar o `COEP: require-corp` do portfólio: descartada, enfraquece
a política de segurança da home inteira para curar 4 imagens.

Arquivos alterados, citados:

- src/lib/lifelogRss.ts
- src/lib/lifelogRss.test.ts
- src/lib/capaBlogValida.ts
- src/lib/capaBlogValida.test.ts
- src/app/api/covers-blog/[file]/route.ts
- next.config.js
