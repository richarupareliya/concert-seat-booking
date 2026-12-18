import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync, unlinkSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import { once } from 'node:events'

const name = 'test-' + randomUUID() + '.db'
process.env.DATABASE_URL = 'file:./' + name
const file = 'prisma/' + name
const sqlite = new DatabaseSync(file)
sqlite.exec(readFileSync('prisma/migrations/202612180001_init/migration.sql', 'utf8'))
sqlite.close()
execFileSync(process.execPath, ['prisma/seed.js'])

const { app } = await import('../src/app.js')
const { db, sweep } = await import('../src/reservations.js')
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
after(async () => {
  await new Promise(resolve => server.close(resolve))
  await db.$disconnect()
  unlinkSync(file)
})

async function request(path, method = 'GET', data, token) {
  const headers = { 'content-type': 'application/json' }
  if (token) headers['x-session-token'] = token
  const res = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
    method, headers, body: JSON.stringify(data),
  })
  return { status: res.status, body: res.status === 204 ? null : await res.json() }
}

const hold = seatIds => request('/holds', 'POST', { concertId: 1, seatIds })
const pay = ({ holdId, sessionToken }, paymentResult = 'success') =>
  request('/bookings', 'POST', { holdId, paymentResult }, sessionToken)
const cancel = ({ holdId, sessionToken }) =>
  request('/holds/' + holdId, 'DELETE', undefined, sessionToken)
const seat = id => db.seat.findUnique({ where: { id } })
const expire = id => db.hold.update({ where: { id }, data: { expiresAt: new Date(0) } })

test('health, concert and inventory', async () => {
  assert.deepEqual(await request('/health'), { status: 200, body: { status: 'ok', database: 'connected' } })
  const concerts = await request('/concerts')
  assert.equal(concerts.status, 200)
  assert.equal(concerts.body.length, 7)
  const result = await request('/concerts/1/seats')
  assert.equal(result.status, 200)
  assert.equal(result.body.length, 100)
  assert.ok(result.body.every(s => s.status === 'AVAILABLE'))
  assert.deepEqual([...new Set(result.body.map(s => s.price))], [5000, 3000, 1500])
  assert.deepEqual([...new Set(result.body.map(s => s.category))], ['VIP', 'Premium', 'Standard'])
})

test('five-minute multi-seat hold, payment and confirmation', async () => {
  const start = Date.now()
  const { status, body } = await hold([1, 21, 51])
  assert.equal(status, 201)
  const end = Date.parse(body.expiresAt)
  assert.ok(end >= start + 300000 && end <= Date.now() + 300000)
  assert.ok(body.sessionToken && body.holdId)
  const paid = await pay(body)
  assert.equal(paid.status, 201)
  assert.equal(paid.body.total, 9500)
  const confirmation = await request('/bookings/' + paid.body.id, 'GET', undefined, body.sessionToken)
  assert.equal(confirmation.status, 200)
  assert.equal(confirmation.body.seats.length, 3)
  assert.ok(confirmation.body.seats.every(s => s.status === 'SOLD'))
  assert.equal((await cancel(body)).status, 409)
  assert.equal((await hold([1])).status, 409)
})

test('failed payment preserves the hold and only its owner can pay or release', async () => {
  const { body } = await hold([2])
  const stranger = { ...body, sessionToken: 'wrong' }
  assert.equal((await pay(stranger)).status, 403)
  assert.equal((await cancel(stranger)).status, 403)
  assert.equal((await pay(body, 'failed')).status, 402)
  assert.equal((await seat(2)).status, 'HELD')
  assert.equal(await db.booking.count({ where: { holdId: body.holdId } }), 0)
  assert.equal((await cancel(body)).status, 204)
  assert.equal((await seat(2)).status, 'AVAILABLE')
})

test('conflicting multi-seat holds roll back all changes', async () => {
  assert.equal((await hold([3, 3])).status, 400)
  assert.equal((await hold([3, 1])).status, 409)
  assert.equal((await seat(3)).status, 'AVAILABLE')
})

test('expired payment is rejected and the next reservation reclaims the seat', async () => {
  const { body } = await hold([4])
  await expire(body.holdId)
  assert.equal((await pay(body)).status, 409)
  assert.equal((await seat(4)).status, 'AVAILABLE')
  assert.equal((await hold([4])).status, 201)
  const other = await hold([8])
  await expire(other.body.holdId)
  assert.equal((await hold([8])).status, 201)
  assert.equal((await pay(body)).status, 409)
})

test('expiry sweep releases unpaid seats and preserves sold seats', async () => {
  const { body } = await hold([5])
  await expire(body.holdId)
  await expire((await seat(1)).holdId)
  await sweep()
  assert.equal((await seat(5)).status, 'AVAILABLE')
  assert.equal((await seat(1)).status, 'SOLD')
})

test('concurrent and repeated payments return a single booking', async () => {
  const { body } = await hold([6])
  const results = await Promise.all([pay(body), pay(body)])
  assert.deepEqual(results.map(r => r.status).sort(), [200, 201])
  const replay = await pay(body)
  assert.equal(replay.status, 200)
  assert.ok(results.every(r => r.body.id === replay.body.id))
  assert.equal(await db.booking.count({ where: { holdId: body.holdId } }), 1)
})

test('simultaneous requests for one seat yield one winner', async () => {
  const results = await Promise.all(Array.from({ length: 8 }, () => hold([7])))
  assert.equal(results.filter(r => r.status === 409).length, 7)
  const winner = results.find(r => r.status === 201)
  assert.equal((await pay(winner.body)).status, 201)
  assert.equal((await seat(7)).status, 'SOLD')
})

test('all seven events independently sell J10 and restrict ticket access', async () => {
  const events = (await request('/concerts')).body
  const unique = new Set()
  for (const event of events) {
    const seats = (await request('/concerts/' + event.id + '/seats')).body
    assert.equal(seats.length, 100)
    const target = seats.find(s => s.label === 'J10')
    assert.equal(target.status, 'AVAILABLE')
    unique.add(target.id)
    const reservation = await request('/holds', 'POST', {concertId:event.id, seatIds:[target.id]})
    assert.equal(reservation.status, 201)
    const payment = await pay(reservation.body)
    assert.equal(payment.status, 201)
    const path = '/bookings/' + payment.body.id
    assert.equal((await request(path)).status, 403)
    assert.equal((await request(path,'GET',undefined,'wrong')).status, 403)
    const receipt = await request(path,'GET',undefined,reservation.body.sessionToken)
    assert.equal(receipt.body.concert.id, event.id)
    assert.equal(receipt.body.seats[0].status, 'SOLD')
    assert.equal(receipt.body.total, target.price)
  }
  assert.equal(unique.size, 7)
})
