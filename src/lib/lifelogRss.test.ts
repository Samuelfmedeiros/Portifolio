import { describe, it, expect, vi, afterEach } from 'vitest'
import { parseRssItems, getLatestLifelogPosts } from './lifelogRss'

const VALID_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>LifeLog</title>
    <item>
      <title>O dashboard que encolheu 74%</title>
      <link>https://lifelog.seu.pet/post/capivara-dashboard/</link>
      <pubDate>Sat, 08 Aug 2026 19:00:00 GMT</pubDate>
      <description>O Dashboard do Capivara tinha 994 linhas.</description>
      <enclosure url="https://lifelog.seu.pet/covers/capivara.webp" type="image/webp" />
      <project>capivara</project>
      <accent>#f59e0b</accent>
    </item>
    <item>
      <title>O pool de conexões</title>
      <link>https://lifelog.seu.pet/post/arachne-pool/</link>
      <pubDate>Sat, 08 Aug 2026 15:00:00 GMT</pubDate>
      <description>O Arachne respondia 200.</description>
      <enclosure url="https://lifelog.seu.pet/covers/arachne-pool.webp" type="image/webp" />
      <project>arachne</project>
      <accent>#7c3aed</accent>
    </item>
    <item>
      <title>Post sem projeto</title>
      <link>https://lifelog.seu.pet/post/sem-projeto/</link>
      <pubDate>Fri, 07 Aug 2026 12:00:00 GMT</pubDate>
      <description>Sem metadata extra.</description>
    </item>
    <item>
      <title>Quarto (não deve aparecer com max=3)</title>
      <link>https://lifelog.seu.pet/post/quarto/</link>
    </item>
  </channel>
</rss>`

const CDATA_RSS = `<rss version="2.0"><channel><item>
  <title><![CDATA[Post com <b>HTML</b> no título]]></title>
  <link><![CDATA[https://lifelog.seu.pet/post/cdata/]]></link>
  <project><![CDATA[tatuengine]]></project>
  <accent><![CDATA[#14b8a6]]></accent>
</item></channel></rss>`

const XXE_RSS = `<?xml version="1.0"?>
<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>
<rss><channel><item>
  <title>&xxe;</title>
  <link>https://evil.com</link>
</item></channel></rss>`

afterEach(() => {
  vi.restoreAllMocks()
})

describe('parseRssItems', () => {
  it('extrai title, url, date, excerpt, cover, project e accent', () => {
    const posts = parseRssItems(VALID_RSS, 3)
    expect(posts).toHaveLength(3)
    expect(posts[0]).toEqual({
      title: 'O dashboard que encolheu 74%',
      url: 'https://lifelog.seu.pet/post/capivara-dashboard/',
      date: 'Sat, 08 Aug 2026 19:00:00 GMT',
      excerpt: 'O Dashboard do Capivara tinha 994 linhas.',
      cover: '/covers-blog/capivara.webp',
      project: 'capivara',
      accent: '#f59e0b',
    })
  })

  it('respeita o limite max', () => {
    expect(parseRssItems(VALID_RSS, 1)).toHaveLength(1)
    expect(parseRssItems(VALID_RSS, 2)).toHaveLength(2)
  })

  it('suporta CDATA em title, link, project e accent', () => {
    const posts = parseRssItems(CDATA_RSS)
    expect(posts[0]?.title).toBe('Post com <b>HTML</b> no título')
    expect(posts[0]?.project).toBe('tatuengine')
    expect(posts[0]?.accent).toBe('#14b8a6')
  })

  it('mantém posts PT e EN no parse (BlogSection filtra por locale)', () => {
    const rss = `<rss><channel>
      <item><title>Post PT</title><link>https://lifelog.seu.pet/post/meu-post/</link></item>
      <item><title>Post EN</title><link>https://lifelog.seu.pet/post/en/meu-post/</link></item>
    </channel></rss>`
    const posts = parseRssItems(rss)
    expect(posts).toHaveLength(2)
    const enPosts = posts.filter((p) => p.url.includes('/en/'))
    const ptPosts = posts.filter((p) => !p.url.includes('/en/'))
    expect(enPosts).toHaveLength(1)
    expect(ptPosts).toHaveLength(1)
    expect(enPosts[0]?.title).toBe('Post EN')
  })

  it('remove DOCTYPE (proteção XXE) e descarta itens com entidades', () => {
    const posts = parseRssItems(XXE_RSS)
    expect(posts).toHaveLength(0)
  })

  // 🔴 03/12/2026 — real, medido em produção: o post "Meu agente disse
  // 'pronto'. Ele estava mentindo." (02/12 14:40 GMT) NUNCA apareceu na home.
  // Causa: o parser descartava qualquer título com entidade HTML ("),
  // então posts com aspas no título desapareciam da seção DO BLOG.
  it('decodifica entidades HTML do título em vez de descartar o post', () => {
    const Q = '&' + 'quot;'
    const rss = `<rss><channel><item>
      <title>Meu agente disse ${Q}pronto${Q}. Ele estava mentindo.</title>
      <link>https://lifelog.seu.pet/post/meu-agente-disse-pronto-ele-estava-mentindo/</link>
      <pubDate>Wed, 02 Dec 2026 14:40:00 GMT</pubDate>
      <description>Ele disse ${Q}pronto${Q} sem prova.</description>
      <project>yurumi</project>
      <accent>#b98a5e</accent>
    </item></channel></rss>`
    const posts = parseRssItems(rss)
    expect(posts).toHaveLength(1)
    expect(posts[0]?.title).toBe('Meu agente disse "pronto". Ele estava mentindo.')
    expect(posts[0]?.excerpt).toBe('Ele disse "pronto" sem prova.')
  })

  it('decodifica entidade numérica e amp', () => {
    const AP = '&' + '#39;'
    const AMP = '&' + 'amp;'
    const rss = `<rss><channel><item>
      <title>O ${AP}feito${AP} sem prova e o ${AMP} que sobrou</title>
      <link>https://lifelog.seu.pet/post/numerico/</link>
    </item></channel></rss>`
    const posts = parseRssItems(rss)
    expect(posts).toHaveLength(1)
    expect(posts[0]?.title).toBe("O 'feito' sem prova e o & que sobrou")
  })

  it('entidade DESCONHECIDA continua derrubando o item', () => {
    const Q = '&' + 'quot;'
    const XXE = '&' + 'xxe;'
    const rss = `<rss><channel><item>
      <title>Título ${Q}válido${Q} mas com ${XXE} no meio</title>
      <link>https://lifelog.seu.pet/post/misto/</link>
    </item></channel></rss>`
    expect(parseRssItems(rss)).toHaveLength(0)
  })

  it('retorna [] para XML vazio/inválido', () => {
    expect(parseRssItems('')).toEqual([])
    expect(parseRssItems('não é xml')).toEqual([])
    expect(parseRssItems(null as unknown as string)).toEqual([])
  })

  it('descarta item se link não é http(s)', () => {
    const rss = `<rss><channel><item><title>X</title><link>javascript:alert(1)</link></item></channel></rss>`
    expect(parseRssItems(rss)).toHaveLength(0)
  })

  it('descarta accent inválido (não-hex) mas mantém o post', () => {
    const rss = `<rss><channel><item><title>X</title><link>https://x.com</link><accent>url(evil)</accent></item></channel></rss>`
    const posts = parseRssItems(rss)
    expect(posts).toHaveLength(1)
    expect(posts[0]?.accent).toBeUndefined()
  })

  // 🔴 13/12/2026 — real, medido em produção (mobile 390): as 4 capas da
  // seção DO BLOG carregavam com naturalWidth=0. O portfólio publica COEP
  // require-corp e o Cloudflare da zona seu.pet reescreve CORP: same-site no
  // lifelog.seu.pet — <img> cross-site era bloqueado (NotSameOrigin).
  // Cura: capa do LifeLog vira path same-origin (/covers-blog/<arquivo>).
  it('reescreve capa do LifeLog para path same-origin (/covers-blog/)', () => {
    const rss = `<rss><channel><item><title>X</title><link>https://lifelog.seu.pet/post/x/</link><enclosure url="https://lifelog.seu.pet/covers/x.webp"/></item></channel></rss>`
    expect(parseRssItems(rss)[0]?.cover).toBe('/covers-blog/x.webp')
  })

  it('mantém cover absoluto quando o host não é do LifeLog', () => {
    const rss = `<rss><channel><item><title>X</title><link>https://lifelog.seu.pet/post/x/</link><enclosure url="https://outro.host/covers/y.webp"/></item></channel></rss>`
    expect(parseRssItems(rss)[0]?.cover).toBe('https://outro.host/covers/y.webp')
  })

  it('descarta cover não-http(s)', () => {
    const rss = `<rss><channel><item><title>X</title><link>https://x.com</link><enclosure url="javascript:alert(1)"/></item></channel></rss>`
    const posts = parseRssItems(rss)
    expect(posts[0]?.cover).toBeUndefined()
  })

  it('ignora posts sem title ou link', () => {
    const rss = `<rss><channel><item><link>https://x.com</link></item><item><title>ok</title><link>https://y.com</link></item></channel></rss>`
    expect(parseRssItems(rss)).toHaveLength(1)
  })
})

describe('getLatestLifelogPosts', () => {
  it('retorna posts quando fetch é bem-sucedido', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => VALID_RSS,
    }))
    const posts = await getLatestLifelogPosts()
    // VALID_RSS tem 4 itens e MAX_POSTS agora é 8 (server busca mais p/ filtrar PT/EN)
    expect(posts).toHaveLength(4)
    expect(posts[0]?.project).toBe('capivara')
    vi.unstubAllGlobals()
  })

  // 🔴 14/09/2026 — regressao do feed EN: o LifeLog virou PT-only no /rss.xml e
  // o BlogSection sumia em modo EN. O fetch agora le os DOIS feeds.
  it('busca os dois feeds (PT + EN) e mescla com dedupe por URL', async () => {
    const PT_RSS = `<rss><channel>
      <item><title>Post PT</title><link>https://lifelog.seu.pet/post/pt/</link><pubDate>Sun, 13 Sep 2026 12:00:00 GMT</pubDate></item>
      <item><title>Duplicado</title><link>https://lifelog.seu.pet/post/dup/</link><pubDate>Sat, 12 Sep 2026 12:00:00 GMT</pubDate></item>
    </channel></rss>`
    const EN_RSS = `<rss><channel>
      <item><title>Post EN</title><link>https://lifelog.seu.pet/en/post/pt/</link><pubDate>Sun, 13 Sep 2026 12:00:00 GMT</pubDate></item>
      <item><title>Duplicado</title><link>https://lifelog.seu.pet/post/dup/</link><pubDate>Sat, 12 Sep 2026 12:00:00 GMT</pubDate></item>
    </channel></rss>`
    vi.stubGlobal('fetch', vi.fn(async (url: unknown) => ({
      ok: true,
      text: async () => (String(url).includes('/en/rss.xml') ? EN_RSS : PT_RSS),
    })))
    const posts = await getLatestLifelogPosts()
    // 3 URLs unicas (a duplicada aparece nos dois feeds)
    expect(posts).toHaveLength(3)
    expect(posts.filter((p) => p.url.includes('/en/'))).toHaveLength(1)
    expect(posts.some((p) => p.url === 'https://lifelog.seu.pet/en/post/pt/')).toBe(true)
    // ordenado por data desc -> o mais velho (dup) cai por ultimo
    expect(posts[posts.length - 1]?.url).toBe('https://lifelog.seu.pet/post/dup/')
    vi.unstubAllGlobals()
  })

  it('um feed fora do ar nao derruba o outro', async () => {
    const PT_RSS = `<rss><channel><item><title>Só PT</title><link>https://lifelog.seu.pet/post/so-pt/</link></item></channel></rss>`
    vi.stubGlobal('fetch', vi.fn(async (url: unknown) => {
      if (String(url).includes('/en/rss.xml')) throw new Error('feed EN caiu')
      return { ok: true, text: async () => PT_RSS }
    }))
    const posts = await getLatestLifelogPosts()
    expect(posts).toHaveLength(1)
    expect(posts[0]?.title).toBe('Só PT')
    vi.unstubAllGlobals()
  })

  it('retorna [] em erro HTTP', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))
    const posts = await getLatestLifelogPosts()
    expect(posts).toEqual([])
    vi.unstubAllGlobals()
  })

  it('retorna [] em falha de rede', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')))
    const posts = await getLatestLifelogPosts()
    expect(posts).toEqual([])
    vi.unstubAllGlobals()
  })
})
