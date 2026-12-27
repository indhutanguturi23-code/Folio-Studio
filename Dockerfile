FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY *.mjs *.jsx *.html *.css ./
RUN chown node:node /app
USER node
EXPOSE 3000
CMD ["npm","start"]
