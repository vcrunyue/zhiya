FROM node:24-bookworm-slim AS build
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm test && node scripts/backup.mjs drill && npm run build

FROM node:24-bookworm-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 \
    ZHIYA_DIR=/data ZHIYA_BACKUP_DIR=/backups
WORKDIR /app
RUN mkdir /data /backups && chown node:node /data /backups && chmod 700 /data /backups
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/lib ./lib
COPY --from=build /app/content ./content
COPY --from=build /app/components/ParentTools.mjs ./components/
COPY --from=build /app/scripts/init.mjs /app/scripts/backup.mjs ./scripts/
USER node
EXPOSE 3000
CMD ["sh","-c","node scripts/init.mjs && exec node server.js"]
