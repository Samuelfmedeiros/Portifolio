#!/usr/bin/env bash
# protect-secrets — bloqueia .env e secret hardcoded no pre-commit do Capivara.
#
# Extraído do `lefthook.yml` em 15/11/2026: o bloco inline acumulou 4 camadas de
# quoting (aspas simples dentro de duplas dentro de YAML block scalar) e um filtro
# novo quebrou o script com "EOF inesperado enquanto procurava por \"". Script
# separado é testável com `bash -n` e não depende do parser de YAML.
#
# Regras:
#   - arquivo *.env bloqueia (exceto *.env.example)
#   - literal hardcoded de secret bloqueia
#   - LEITURA de ambiente é permitida (os.getenv, os.environ, process.env, ${VAR})
#   - linha de controle (if/elif/while/assert/return/and/or/not) não é atribuição
#   - placeholder de teste/CI (ci-test, dummy, fake, example, ...) é permitido
set -u

FAILED=0
STAGED=$(git diff --cached --name-only --diff-filter=ACM)
[ -z "$STAGED" ] && exit 0

PATTERNS='SERVICE_KEY|SECRET_KEY|PASSWORD|API_KEY|SECRET|TOKEN'

for FILE in $STAGED; do
  [ -f "$FILE" ] || continue

  # .env.example é permitido (placeholders)
  case "$FILE" in
    *.env.example) continue ;;
  esac

  # Block .env files
  case "$FILE" in
    *.env) echo "⛔ '$FILE' é um arquivo .env — não pode ser commitado."; FAILED=1 ;;
  esac

  # Candidatos: identificador de secret seguido de = ou :
  CANDIDATOS=$(grep -nE "(${PATTERNS})[[:space:]]*[=:]" "$FILE" 2>/dev/null || true)
  [ -z "$CANDIDATOS" ] && continue

  # Filtro 1 — leitura de ambiente é prática correta, não secret
  CANDIDATOS=$(printf '%s\n' "$CANDIDATOS" | grep -vE 'os\.(getenv|environ)|process\.env|import\.meta\.env|getenv\(|\$\{|environ\[' || true)
  # Filtro 2 — identificador entre aspas = string comparada/parseada
  CANDIDATOS=$(printf '%s\n' "$CANDIDATOS" | grep -vE "[\"'][A-Z0-9_]*(${PATTERNS})[[:space:]]*[=:]" || true)
  # Filtro 3 — placeholder de teste/CI
  CANDIDATOS=$(printf '%s\n' "$CANDIDATOS" | grep -viE '[=:][[:space:]]*["'"'"']?(ci-test|ci_test|dummy|fake|example|placeholder|changeme|change-me|test-secret|test_secret|xxx|todo)' || true)
  # Filtro 3b — valor quoted de 0-2 chars e' fixture de teste, nunca secret real ('k', 'x', '')
  CANDIDATOS=$(printf '%s\n' "$CANDIDATOS" | grep -vE "[=:][[:space:]]*[\"'][^\"']{0,2}[\"']" || true)
  # Filtro 4 — linha de controle não atribui secret (if X: / assert X ...)
  CANDIDATOS=$(printf '%s\n' "$CANDIDATOS" | grep -vE '^[0-9]+:[[:space:]]*(if|elif|while|assert|return|and|or|not)([[:space:](]|$)' || true)
  # Filtro 5 — comentário descreve a regra, não atribui valor
  CANDIDATOS=$(printf '%s\n' "$CANDIDATOS" | grep -vE '^[0-9]+:[[:space:]]*#' || true)
  # Filtro 6 — declaracao de TIPO (TS): `API_KEY: string;` / `TOKEN?: string` nao e' valor.
  #            So casa quando o lado direito e' um tipo nu (primitivo ou NomeDeTipo), sem quotes.
  CANDIDATOS=$(printf '%s\n' "$CANDIDATOS" | grep -vE '^[0-9]+:[[:space:]]*[A-Za-z_$][A-Za-z0-9_$]*\??:[[:space:]]*(string|number|boolean|unknown|any|object|never|void|[A-Z][A-Za-z0-9_]*)(\[\])?(<[^>]*>)?\??[[:space:]]*[;,]?[[:space:]]*$' || true)

  if [ -n "$CANDIDATOS" ]; then
    echo "⛔ Possível secret hardcoded em '$FILE':"
    echo "$CANDIDATOS"
    FAILED=1
  fi
done

if [ "$FAILED" -ne 0 ]; then
  echo "Commit abortado."
  exit 1
fi
exit 0
