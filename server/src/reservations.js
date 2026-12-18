import { createHash, randomBytes } from 'node:crypto'
import { PrismaClient } from '@prisma/client'

export const db = new PrismaClient()
const duration = 5 * 60 * 1000
const hash = token => createHash('sha256').update(token).digest('hex')
const available = { status: 'AVAILABLE', holdId: null }
const seats = { orderBy: { id: 'asc' }, omit: { holdId: true } }

export function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

// Write first to acquire SQLite's writer lock before reading reservation state.
async function clearExpired(tx) {
  const expired = { expiresAt: { lte: new Date() }, booking: null }
  await tx.seat.updateMany({
    where: { status: 'HELD', hold: expired },
    data: available,
  })
  await tx.hold.deleteMany({ where: expired })
}

export function sweep() {
  return db.$transaction(clearExpired)
}

export async function listSeats(concertId) {
  await sweep()
  const concert = await db.concert.findUnique({
    where: { id: concertId }, select: { seats },
  })
  if (!concert) fail(404, 'Concert not found')
  return concert.seats
}

export async function reserve(concertId, seatIds) {
  if (!Array.isArray(seatIds) || !seatIds.length || seatIds.length > 100 ||
      seatIds.some(id => !Number.isSafeInteger(id) || id < 1) ||
      new Set(seatIds).size !== seatIds.length) {
    fail(400, 'Provide 1 to 100 distinct positive seat IDs')
  }

  const sessionToken = randomBytes(32).toString('hex')
  return db.$transaction(async tx => {
    await clearExpired(tx)
    if (!await tx.concert.findUnique({ where: { id: concertId } })) {
      fail(404, 'Concert not found')
    }
    const expiresAt = new Date(Date.now() + duration)
    const hold = await tx.hold.create({
      data: { concertId, expiresAt, tokenHash: hash(sessionToken) },
    })
    const result = await tx.seat.updateMany({
      where: { concertId, id: { in: seatIds }, status: 'AVAILABLE' },
      data: { status: 'HELD', holdId: hold.id },
    })
    // Throwing rolls back even the seats that matched the update.
    if (result.count !== seatIds.length) fail(409, 'One or more seats are unavailable')
    return { holdId: hold.id, sessionToken, expiresAt, seatIds }
  })
}

async function ownedHold(tx, id, token) {
  if (typeof id !== 'string' || !id) fail(400, 'A hold ID is required')
  if (typeof token !== 'string' || !token) fail(403, 'Session token required')
  const hold = await tx.hold.findUnique({
    where: { id }, include: { booking: true, seats },
  })
  if (!hold) return null
  if (hold.tokenHash !== hash(token)) fail(403, 'Invalid session token')
  return hold
}

async function withOwnedHold(id, token, operation) {
  const result = await db.$transaction(async tx => {
    await clearExpired(tx)
    const hold = await ownedHold(tx, id, token)
    // Commit expiry cleanup before reporting a missing hold to the caller.
    if (!hold) return null
    return operation(tx, hold)
  })
  if (result === null) fail(409, 'Hold expired or released')
  return result
}

export function release(id, token) {
  return withOwnedHold(id, token, async (tx, hold) => {
    if (hold.booking) fail(409, 'Already booked')
    await tx.seat.updateMany({ where: { holdId: id, status: 'HELD' }, data: available })
    await tx.hold.delete({ where: { id } })
  })
}

export function book(holdId, token, paymentResult) {
  if (!['success', 'failed'].includes(paymentResult)) {
    fail(400, 'paymentResult must be success or failed')
  }
  return withOwnedHold(holdId, token, async (tx, hold) => {
    if (hold.booking) return { booking: hold.booking, replay: true }
    if (hold.expiresAt <= new Date()) fail(409, 'Hold expired')
    if (paymentResult === 'failed') fail(402, 'Payment failed. Retry before the hold expires.')

    const sold = await tx.seat.updateMany({
      where: { holdId, status: 'HELD', hold: { expiresAt: { gt: new Date() } } },
      data: { status: 'SOLD' },
    })
    if (!sold.count || sold.count !== hold.seats.length) fail(409, 'Hold no longer valid')
    const total = hold.seats.reduce((sum, seat) => sum + seat.price, 0)
    const booking = await tx.booking.create({ data: { holdId, total } })
    return { booking, replay: false }
  })
}

export async function getBooking(id, token) {
  const result = await db.booking.findUnique({
    where: { id },
    include: { hold: { select: { concert: true, seats, tokenHash: true } } },
  })
  if (!result) fail(404, 'Booking not found')
  const { hold, ...booking } = result
  if (!token || typeof token !== 'string' || hold.tokenHash !== hash(token)) fail(403, 'Invalid session token')
  return { ...booking, concert: hold.concert, seats: hold.seats }
}

