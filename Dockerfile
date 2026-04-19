# --- build ---
FROM node:22-bookworm-slim AS build

WORKDIR /app

ARG API_BASE_URL=http://localhost:8000
ENV API_BASE_URL=${API_BASE_URL}

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .

# Sobrescribe environment de producción con la URL del API (desde el navegador del usuario).
RUN node -e "\
  const fs=require('fs');\
  const u=process.env.API_BASE_URL||'http://localhost:8000';\
  fs.writeFileSync('src/environments/environment.ts',\
    'export const environment = { production: true, apiBaseUrl: ' + JSON.stringify(u) + ' };\\n');\
"

RUN npm run build -- --configuration production

# --- serve ---
FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/fde-rag-chat/browser /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
