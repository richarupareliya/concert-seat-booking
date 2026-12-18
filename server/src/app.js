import { describe } from './catalog.js'
import express from 'express'
import { db, fail, listSeats, reserve, release, book, getBooking } from './reservations.js'

export const app = express()
app.use(express.json({ limit: '16kb' }))
app.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

function concertId(value) {
  if (!Number.isSafeInteger(value) || value < 1) fail(400, 'Invalid concert ID')
  return value
}

function token(req) {
  return req.get('x-session-token') ?? req.body?.sessionToken
}

app.get('/api/health', async (_req, res) => {
  try {
    await db.$queryRaw`SELECT 1`
    res.json({ status: 'ok', database: 'connected' })
  } catch {
    res.status(503).json({ status: 'error', database: 'unavailable' })
  }
})

app.get('/api/concerts', async (_req, res) => {
  const events = await db.concert.findMany({
    orderBy: { startsAt: 'asc' },
    include: { seats: { select: { price: true, status: true } } },
  })
  res.json(events.map(({seats,...event}) => {
    const free = seats.filter(s => s.status === 'AVAILABLE')
    return { ...describe(event), available: free.length, capacity: seats.length,
      sold: seats.filter(s => s.status === 'SOLD').length,
      startingPrice: Math.min(...(free.length ? free : seats).map(s => s.price)) }
  }))
})

app.get('/api/concerts/:id/seats', async (req, res) => {
  res.json(await listSeats(concertId(Number(req.params.id))))
})

app.post('/api/holds', async (req, res) => {
  const { concertId: id, seatIds } = req.body ?? {}
  res.status(201).json(await reserve(concertId(id), seatIds))
})

app.delete('/api/holds/:id', async (req, res) => {
  await release(req.params.id, token(req))
  res.sendStatus(204)
})

app.post('/api/bookings', async (req, res) => {
  const { holdId, paymentResult } = req.body ?? {}
  const result = await book(holdId, token(req), paymentResult)
  res.status(result.replay ? 200 : 201).json(result.booking)
})

app.get('/api/bookings/:id', async (req, res) => {
  res.json(await getBooking(req.params.id, token(req)))
})

app.use((error, _req, res, _next) => {
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: error.message })
  }
  console.error(error)
  res.status(500).json({ error: 'Internal server error' })
})

