#!/bin/sh
# Na BR, API_PROXY_TARGET e obrigatoria e diferente da API da Polonia (que e o padrao da imagem).
if [ "$(printf '%s' "${STORE_COUNTRY:-PL}" | tr '[:lower:]' '[:upper:]' | tr -d ' ')" = "BR" ]; then
  case "${API_PROXY_TARGET:-}" in
    ""|*n8n-wolfstore-api.sulcxk*|*n8n_wolfstore-api:*)
      echo "ERRO: defina API_PROXY_TARGET com o endereco da API do Brasil." >&2
      rm -f /etc/nginx/conf.d/default.conf
      exit 1 ;;
  esac
fi
exit 0
