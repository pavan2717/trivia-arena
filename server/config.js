import { fileURLToPath } from 'node:url'
import path from 'node:path'
import dotenv from 'dotenv'

const here = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(here, '..')

dotenv.config({ path: path.join(projectRoot, '.env'), quiet: true })

function list(value, fallback) {
  if (!value) return fallback
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
}

export const config = {
  projectRoot,
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  clientOrigins: list(process.env.CLIENT_ORIGIN, [
    'http://localhost:5173',
    'http://localhost:5174',
  ]),
  databaseUrl: process.env.DATABASE_URL ?? null,
}

export const databaseEnabled = Boolean(config.databaseUrl)
