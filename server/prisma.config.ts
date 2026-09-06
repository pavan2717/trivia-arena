import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { defineConfig } from 'prisma/config'

// Prisma 7 reads the connection URL from here rather than from schema.prisma.
// The schema itself stays at the project root; only the CLI config lives beside
// the server, which is where the Prisma dependencies are installed.
const here = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(here, '../.env'), quiet: true })

// `generate`, `validate` and `format` never open a connection, so a placeholder
// keeps them working before anyone has provisioned Postgres. `migrate` will
// fail loudly against it, which is the correct outcome.
const url =
  process.env.DATABASE_URL ?? 'postgresql://user:password@localhost:5432/trivia_arena?schema=public'

export default defineConfig({
  schema: '../prisma/schema.prisma',
  migrations: {
    path: '../prisma/migrations',
  },
  datasource: { url },
})
