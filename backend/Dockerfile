# Se construye desde la raíz del repo (ver compose.yml) para incluir frontend y game-logic
FROM node:24-alpine

WORKDIR /app/backend

COPY backend/package.json backend/package-lock.json ./

RUN npm ci --omit=dev

COPY backend/src ./src
COPY frontend /app/frontend
COPY game-logic /app/game-logic

USER node

EXPOSE 3000

CMD ["node", "src/server.js"]
