# Creating multi-stage build for production
FROM node:22-alpine AS build
RUN apk update && apk add --no-cache build-base gcc autoconf automake zlib-dev libpng-dev vips-dev git > /dev/null 2>&1
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /app
COPY package.json package-lock.json ./
#1
RUN sed -i "s/npm-registry/103.171.92.59/g" package-lock.json

RUN npm install -g node-gyp
RUN npm config set fetch-retry-maxtimeout 600000 -g && npm install --only=production
ENV PATH=/app/node_modules/.bin:$PATH
WORKDIR /app
COPY . .

RUN cd src/plugins/agent-chat-box && npm install --include=dev && npm run build

# 2. FIX: Build the docs-portal plugin
RUN sed -i "s/npm-registry/103.171.92.59/g" src/plugins/docs-portal/package-lock.json
RUN sed -i "s/npm-registry/103.171.92.59/g" src/plugins/docs-portal/client/package-lock.json
RUN cd src/plugins/docs-portal && npm install --include=dev && npm run build
RUN cd src/plugins/docs-portal/client && npm install --include=dev && npm run build

#3
ENV NODE_OPTIONS="--max-old-space-size=4096"

RUN npm run build

# Creating final production image
FROM node:22-alpine
RUN apk add --no-cache vips-dev
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app ./
COPY --from=build /app/src/plugins/docs-portal/client/dist/ ./public/

ENV PATH=/app/node_modules/.bin:$PATH

RUN chown -R node:node /app
USER node
EXPOSE 1337
CMD ["npm", "run", "start"]

