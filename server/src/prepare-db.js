import { closeSync, openSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Some Windows Prisma installations require the SQLite file to exist first.
const url = process.env.DATABASE_URL
if (url?.startsWith('file:./')) {
  const path = fileURLToPath(new URL('../prisma/' + url.slice(5), import.meta.url))
  closeSync(openSync(path, 'a'))
}
