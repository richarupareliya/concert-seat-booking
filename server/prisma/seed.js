import { PrismaClient } from '@prisma/client'
import { shows } from '../src/catalog.js'

const db = new PrismaClient()
try {
  for (const show of shows) {
    const seats = Array.from({length:100}, (_, i) => {
      const label = String.fromCharCode(65 + Math.floor(i/10)) + (i%10+1)
      const [category,price] = i < 20 ? ['VIP',show.base+3500] :
        i < 50 ? ['Premium',show.base+1500] : ['Standard',show.base]
      return {label,category,price}
    })
    await db.concert.upsert({
      where:{id:show.id}, update:show.id===1 ? {title:show.artist+' - '+show.name} : {},
      create:{id:show.id,title:show.artist+' - '+show.name,startsAt:new Date(show.startsAt),seats:{create:seats}},
    })
  }
  console.log('ENCORE events and seats:', await db.concert.count(), await db.seat.count())
} finally {
  await db.$disconnect()
}

