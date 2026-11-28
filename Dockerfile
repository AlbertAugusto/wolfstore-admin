# Wolf Store Admin — build do painel (Vite) + servido por Nginx
# O painel chama a API por /api relativo; o Nginx faz proxy para a API nova.
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# build gera tsc + vite build -> dist/
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/templates/default.conf.template
# O entrypoint do nginx:alpine preenche o template com essas duas vars.
# API_ORIGIN = URL completa (https://host) ; API_HOST = só o host.
ENV NGINX_ENVSUBST_FILTER="^(API_ORIGIN|API_HOST)$"
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
