# use the official Node.js image
FROM node:22-alpine as base
WORKDIR /usr/src/app

# install dependencies into temp directory
# this will cache them and speed up future builds
FROM base AS install
# install with --production (exclude devDependencies)
RUN mkdir -p /temp/prod
COPY package.json package-lock.json /temp/prod/
RUN cd /temp/prod && npm ci --omit=dev

# copy node_modules from temp directory
# then copy all (non-ignored) project files into the image
FROM base AS prerelease
COPY . .

# copy production dependencies and source code into final image
FROM base AS release
COPY --from=install /temp/prod/node_modules node_modules
COPY --from=prerelease /usr/src/app/*.js ./
COPY --from=prerelease /usr/src/app/public ./public
COPY --from=prerelease /usr/src/app/package.json .
ENV DATABASE_PATH=/data/clinic.db

# run the app
# A mounted volume belongs to root, so hand it to the app user at startup and then drop root.
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001 -G nodejs
EXPOSE 3000/tcp
ENTRYPOINT [ "sh", "-c", "mkdir -p /data && chown -R nodejs /data && exec su nodejs -s /bin/sh -c 'exec node index.js'" ]
