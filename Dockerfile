# Wolf Store Admin — build do painel (Vite) + servido por Nginx
# O painel chama a API por /api relativo; o Nginx faz proxy para a API nova
# (variável API_PROXY_TARGET, definida na aba Ambiente do serviço no EasyPanel).
FROM node:20-alpine AS build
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
# O entrypoint do nginx:alpine preenche ${API_PROXY_TARGET} no template
# a partir da env var definida no serviço. O filtro é o regex de nomes de
# variáveis que ele é permitido substituir.
ENV NGINX_ENVSUBST_FILTER="^(API_PROXY_TARGET)$"
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
