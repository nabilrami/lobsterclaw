FROM node:22-alpine AS builder
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Install dependencies
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Build
COPY . .
RUN pnpm build

# Serve
FROM node:22-alpine
COPY --from=builder /app/dist /app/dist
COPY server.js /app/server.js
EXPOSE 8080
CMD ["node", "/app/server.js"]
