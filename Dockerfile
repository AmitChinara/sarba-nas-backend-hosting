# Build the image on a machine matching the NAS CPU architecture.
FROM node:22-alpine

ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

EXPOSE 3000
USER node

CMD ["node", "server.js"]
