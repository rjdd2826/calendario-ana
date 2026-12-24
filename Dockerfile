FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build:assets && npm run build:worker
ENV HOST=0.0.0.0
CMD ["node","scripts/start-railway.mjs"]
