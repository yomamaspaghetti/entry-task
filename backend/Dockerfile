FROM node:26.15.1-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN node ace build

FROM node:26.15.1-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/build ./
RUN npm ci --omit=dev
EXPOSE 4000
CMD ["sh", "-c", "node ace migration:run --force && node bin/server.js"]
