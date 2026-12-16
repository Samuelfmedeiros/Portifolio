// Validador do nome de arquivo de capa do blog (/covers-blog/<arquivo>).
// Regra dura: só basename com extensão allowlist — sem "/" nem ".." a URL
// não pode escapar de lifelog.seu.pet/covers/ (SSRF).
const EXTENSOES = new Set(["webp", "png", "jpg", "jpeg", "gif", "avif"]);
const ARQUIVO_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export function nomeCapaValido(file: string): boolean {
  if (!ARQUIVO_RE.test(file)) return false;
  if (file.includes("/") || file.includes("\\") || file.includes("..")) return false;
  const ext = file.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSOES.has(ext);
}
