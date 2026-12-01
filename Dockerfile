FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build:assets
ENV HOST=0.0.0.0
CMD ["npm","run","start:railway"]
