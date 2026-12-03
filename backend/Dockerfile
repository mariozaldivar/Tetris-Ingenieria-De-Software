# Esto define la imagen que usaremos (node en este caso)
FROM node:24-alpine 

# Esto crea la carpeta /app dentro del contenedor, y hace cd a esta
WORKDIR /app 

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

COPY src ./src

USER node

EXPOSE 3000

CMD ["node", "src/server.js"]
