#!/usr/bin/env bash
# Deploy direto da ACADEMIA 9 para o Cloudflare Pages
# (Caminho B documentado em docs/DEPLOY.md, seção 5.1).
#
# Requisito: CLOUDFLARE_API_TOKEN no ambiente, token com permissão
# "Cloudflare Pages: Edit". Nunca commitar o token.
#
# Uso:  export CLOUDFLARE_API_TOKEN=...   &&  bash scripts/publicar_cloudflare.sh
set -euo pipefail

cd "$(dirname "$0")/.."

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  echo "ERRO: CLOUDFLARE_API_TOKEN não definido no ambiente."
  echo ""
  echo "Como resolver:"
  echo "  1. dash.cloudflare.com > ícone do usuário > My Profile > API Tokens"
  echo "  2. Criar token com permissão 'Cloudflare Pages — Edit'"
  echo "  3. export CLOUDFLARE_API_TOKEN=...   (sem commitar)"
  echo "  4. Rodar novamente: bash scripts/publicar_cloudflare.sh"
  exit 1
fi

echo "==> Build de produção (typechecks + vite build)"
npm run build

echo ""
echo "==> Deploy para o Cloudflare Pages (projeto: academia9)"
npx wrangler pages deploy

echo ""
echo "==> Concluído. Valide o endpoint /api/health no domínio publicado"
echo "    e siga o checklist pós-deploy em docs/DEPLOY.md."
