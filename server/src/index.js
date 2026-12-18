import { app } from './app.js'
import { db, sweep } from './reservations.js'

const port = Number(process.env.PORT || 3000)
await db.$connect()
await sweep()
setInterval(() => sweep().catch(console.error), 10_000).unref()
app.listen(port, '127.0.0.1', () => {
  console.log(`ENCORE API listening on http://127.0.0.1:${port}`)
})
