FROM node:22-bookworm-slim AS web
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/public ./public
COPY frontend/src ./src
ARG REACT_APP_GOOGLE_CLIENT_ID
ENV GENERATE_SOURCEMAP=false
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app/backend
ENV NODE_ENV=production
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/server.js ./
COPY backend/models ./models
COPY backend/routes ./routes
COPY backend/middleware ./middleware
COPY --from=web /app/frontend/build /app/frontend/build
USER node
EXPOSE 5000
CMD ["node", "server.js"]
