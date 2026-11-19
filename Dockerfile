# Compila la PWA y la sirve con Caddy. Railway usa este archivo automáticamente.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Railway pasa las variables del servicio como argumentos de compilación.
ARG SUPABASE_URL
ARG SUPABASE_ANON_KEY
RUN if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_ANON_KEY" ]; then \
      echo "Falta SUPABASE_URL o SUPABASE_ANON_KEY en las variables del servicio." >&2; exit 1; \
    fi
RUN npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/geonotas/browser /srv
