# Wolf Store Admin — build do painel (Vite) dentro do Docker + Nginx.
# O painel chama a API por /api relativo; o Nginx faz proxy para a API via
# a variável API_PROXY_TARGET (aba Ambiente do serviço no EasyPanel).
FROM node:20 AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npx vite build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/templates/default.conf.template

# O entrypoint do nginx:alpine preenche ${API_PROXY_TARGET} no template.
# O filtro limita a substituição a esta variável. O valor abaixo é o PADRÃO
# (URL pública da API); se o serviço definir API_PROXY_TARGET, ele sobrescreve.
ENV NGINX_ENVSUBST_FILTER="^(API_PROXY_TARGET|STORE_COUNTRY)$"
# Padrao = painel da Polonia.
ENV STORE_COUNTRY=PL
ENV API_PROXY_TARGET="https://n8n-wolfstore-api.sulcxk.easypanel.host"

# O painel BR nunca pode apontar para a API da Polonia.
COPY checar-br.sh /docker-entrypoint.d/10-checar-br.sh
RUN chmod +x /docker-entrypoint.d/10-checar-br.sh

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
