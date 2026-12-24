FROM node:22-bookworm-slim AS build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY . .
RUN npm run build && npm test

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production TYKLAB_PUBLIC=1 PORT=4318
RUN mkdir /data && chown node:node /data
COPY --from=build /build/index.html /build/server.mjs /build/quota.mjs /build/physics.js /build/connector.mjs /build/assistant.js /build/package.json ./
COPY --from=build /build/stands/ ./stands/
COPY --from=build /build/pwa/ ./pwa/
USER node
CMD ["node", "server.mjs"]
