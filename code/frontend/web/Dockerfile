# Image du poste de pilotage web ChantierSync : le site construit par Vite,
# servi par Nginx, qui relaie aussi /api, /admin et /static vers le serveur
# Django. Le navigateur ne parle donc qu'à une seule origine (pas de CORS).

# --- Étape 1 : construction du site -------------------------------------------
FROM node:24-alpine AS construction

WORKDIR /web
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
# L'API est appelée sur la même origine (/api), relayée par Nginx. La
# simulation est coupée : le site parle au vrai serveur.
ARG VITE_API_BASE_URL=/api
ARG VITE_USE_MOCKS=false
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_USE_MOCKS=$VITE_USE_MOCKS
RUN npm run build

# --- Étape 2 : service du site ------------------------------------------------
FROM nginx:1.28-alpine

# Adresse du serveur Django, substituée au démarrage dans le modèle de
# configuration (mécanisme « templates » de l'image officielle Nginx).
ENV API_AMONT=http://api:8000

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=construction /web/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1/"]
