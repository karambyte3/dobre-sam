FROM node:22-bookworm-slim

# Prisma има нужда от OpenSSL
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --ignore-scripts; else npm install --ignore-scripts; fi

COPY prisma ./prisma
RUN npx prisma generate

COPY . .
RUN mkdir -p /data

EXPOSE 3001

# 1) създава таблиците  2) seed само първия път  3) стартира сървъра
CMD ["sh", "-c", "npx prisma db push --skip-generate && ([ -f /data/.seeded ] || (node prisma/seed.js && touch /data/.seeded)) && exec node --watch src/index.js"]