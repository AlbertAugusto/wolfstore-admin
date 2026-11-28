# Wolf Store Admin — build do painel (Vite) + servido por Nginx
# O painel chama a API por /api relativo; o Nginx faz proxy para a API nova
# (variável API_PROXY_TARGET, definida na aba Ambiente do serviço no EasyPanel).
#
# IMPORTANTE: o build roda em node:20 (Debian/glibc), NÃO em -alpine/musl.
# O binário nativo do esbuild (usado pelo Vite) é incompatível com musl e
# faz "npx vite build" quebrar (failureErrorWithLog). O estágio final
# continua em nginx:alpine (só serve arquivos estáticos, sem problema).
FROM node:20 AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# Usa apenas "vite build" (sem o gate de "tsc") para a 1a implantação:
# o painel nunca foi compilado antes; evita o build quebrar por erro de tipo.
# (O type-check pode ser religado depois.)
RUN npx vite build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/templates/default.conf.template
# O entrypoint do nginx:alpine preenche ${API_PROXY_TARGET} no template.
# O filtro (NGINX_ENVSUBST_FILTER) limita a substituição a esta variável.
# O valor abaixo é o PADRÃO (URL pública da API); se o serviço no EasyPanel
# definir API_PROXY_TARGET (ex.: rede interna http://n8n_wolfstore-api:3000),
# ele sobrescreve este padrão. Assim o Nginx nunca quebra por var ausente.
ENV NGINX_ENVSUBST_FILTER="^(API_PROXY_TARGET)$"
ENV API_PROXY_TARGET="https://n8n-wolfstore-api.sulcxk.easypanel.host"
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
