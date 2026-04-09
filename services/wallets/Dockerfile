FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json ./
COPY prisma ./prisma/
RUN bun install && bunx prisma generate

COPY . .

EXPOSE 4002

CMD ["sh", "-c", "bunx prisma db push --skip-generate && bun run src/main.ts"]
