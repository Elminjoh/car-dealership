# Client preview / staging image. SQLite and uploads live on a volume mounted
# at /data so the demo (and anything the client adds) survives redeploys.
# Set AUTH_SECRET and PREVIEW_PASSWORD on the host. See "Showing the client a
# preview" in README.md.
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY . .

# The build pre-renders the 404 page, which reads the dealership settings,
# so give it a throwaway database.
RUN DATABASE_URL=file:/tmp/build.db npx prisma db push --skip-generate \
  && DATABASE_URL=file:/tmp/build.db npm run build \
  && rm -f /tmp/build.db \
  && mkdir -p /data

ENV NODE_ENV=production \
    DATABASE_URL=file:/data/preview.db \
    UPLOAD_DIR=/data/uploads \
    PORT=3000

EXPOSE 3000

# Creates the tables and loads the demo data on first start, then runs the site.
CMD ["npm", "run", "start:preview"]
