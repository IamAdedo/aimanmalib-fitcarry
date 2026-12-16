# fitcarry-server: the Next.js app in standalone mode (ADR 0011). Built by deploy/deploy.sh from a clean `git archive HEAD`
# with the house image builder. No secret enters the image: .env and state/ are supplied at run time (deploy/compose.yaml).
FROM node:22-bookworm-slim AS bina
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
# better-sqlite3 (quote reader cache and spend caps) compiles from source when no prebuilt binary matches this Node;
# the tools stay in this build stage only. Both stages are bookworm, so the compiled addon runs in the runtime stage.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
RUN npm ci --no-audit --no-fund
COPY . .
# public/ may be empty (and so absent from git); the runtime stage copies it either way.
RUN mkdir -p public && npm run build

FROM node:22-bookworm-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=bina /app/.next/standalone ./
COPY --from=bina /app/.next/static ./.next/static
COPY --from=bina /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=120s --timeout=5s --start-period=30s --start-interval=2s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
