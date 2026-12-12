FROM node:22-bookworm-slim
WORKDIR /app

# Първо само package файловете -> кеширан слой за dependency-тата
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev"]