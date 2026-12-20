import { describe, it, expect } from 'vitest'
import { nomeCapaValido } from './capaBlogValida'

// Contrato anti-SSRF do /covers-blog/<arquivo>: só basename com extensão
// allowlist. Sem "/" nem ".." o destino não sai de lifelog.seu.pet/covers/.
describe('nomeCapaValido', () => {
  it('aceita nomes de capa reais', () => {
    expect(nomeCapaValido('tatuengine-o-binding-que-travou-o-ci.webp')).toBe(true)
    expect(nomeCapaValido('capa_2026-12-13.PNG')).toBe(true)
    expect(nomeCapaValido('a.jpg')).toBe(true)
  })

  it('recusa path traversal e separadores', () => {
    expect(nomeCapaValido('../vercel.json')).toBe(false)
    expect(nomeCapaValido('..%2fetc%2fpasswd')).toBe(false)
    expect(nomeCapaValido('a/b.webp')).toBe(false)
    expect(nomeCapaValido('a\\b.webp')).toBe(false)
  })

  it('recusa extensão fora da allowlist (pdf, svg, html)', () => {
    expect(nomeCapaValido('Samuel_Andrade_2026.pdf')).toBe(false)
    expect(nomeCapaValido('x.svg')).toBe(false)
    expect(nomeCapaValido('x.html')).toBe(false)
    expect(nomeCapaValido('semextensao')).toBe(false)
  })
})