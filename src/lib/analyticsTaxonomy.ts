/**
 * Ids de analytics estáveis.
 *
 * Medido em producao 04/12/2026: `ProjectHangar` montava o id como
 * `project.open.${repo.name.toLowerCase()}` — o nome "Skills Shop" gerava
 * `project.open.skills shop`, com ESPACO no meio do id. Id com espaco nao
 * agrupa em funil e quebra qualquer agrupacao por prefixo no OpenPanel.
 *
 * Regra: id de analytics e sempre slug (minuscula, sem acento, sem espaco,
 * sem caractere especial). Quem deriva id de nome de projeto passa por aqui.
 */

/** "Skills Shop" -> "skills-shop"; "Ação" -> "acao". */
export function slugId(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Id completo do clique que abre o card de projeto. */
export function projectOpenId(nome: string): string {
  return `project.open.${slugId(nome)}`;
}