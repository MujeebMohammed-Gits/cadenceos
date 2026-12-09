# syntax=docker/dockerfile:1
# CadenceOS MCP server — multi-stage production image.
# Build: docker build -t cadenceos/mcp-server .
# Run:   docker run -p 3000:3000 cadenceos/mcp-server

# ---------------- Stage 1: dependencies ----------------
FROM node:22-slim AS deps
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY packages ./packages
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# ---------------- Stage 2: build ----------------
FROM node:22-slim AS build
WORKDIR /app
ENV NODE_ENV=development
COPY package.json package-lock.json ./
COPY packages ./packages
RUN npm ci
COPY . .
RUN npm run build

# ---------------- Stage 3: runtime ----------------
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    TRANSPORT=streamable-http

# Non-root user for least-privilege execution.
RUN groupadd -r cadenceos && useradd -r -g cadenceos -d /app -s /sbin/nologin cadenceos

# Copy built output + production node_modules.
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/package.json ./package.json

# Healthcheck: poll the Streamable HTTP initialize endpoint.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:${PORT}/mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2024-11-05',capabilities:{}}})}).then(r=>r.ok?process.exit(0):process.exit(1)).catch(()=>process.exit(1))"

USER cadenceos

EXPOSE 3000

# Default: Streamable HTTP transport. Override TRANSPORT=stdio for stdio mode.
CMD ["node", "packages/server/dist/transports/streamable-http.js"]
