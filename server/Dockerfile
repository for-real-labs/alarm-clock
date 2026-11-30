FROM node:24-alpine
WORKDIR /app
COPY index.mjs voice.mjs voices.json ./
USER node
CMD ["node", "index.mjs"]
