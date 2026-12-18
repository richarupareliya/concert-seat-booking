import { createRoot } from 'react-dom/client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { Discovery, Bookings, Header, Footer } from './discovery'
import { X, CircleAlert, ArrowLeft } from 'lucide-react'
import { api, available, saved, save } from './api'
import { Home, MapView, Checkout, Confirmation, Splash } from './views'
import '@fontsource-variable/outfit'
import './styles.css'

function App() {
  const [splash, setSplash] = useState(() => !saved('seen'))
  const [events,setEvents] = useState([])
  const [eventId,setEventId] = useState(() => saved('hold')?.concert.id || 1)
  const concert = events.find(e=>e.id===eventId)
  const [genre,setGenre] = useState('')
  const [favs,setFavs] = useState(()=>JSON.parse(localStorage.getItem('encore.favs') || '[]'))
  const [tickets,setTickets] = useState(()=>saved('tickets') || (saved('ticket') ? [saved('ticket')] : []))
  function heart(id) {
    const next = favs.includes(id) ? favs.filter(x=>x!==id) : [...favs,id]
    setFavs(next)
    localStorage.setItem('encore.favs',JSON.stringify(next))
  }
  const [inventory, setInventory] = useState([])
  const [ids, select] = useState([])
  const [hold, setHold] = useState(() => saved('hold'))
  const [ticket, setTicket] = useState(() => saved('ticket'))
  const [page, go] = useState(hold ? 'checkout' : saved('confirmed') && ticket ? 'ticket' : 'home')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const [message, notify] = useState('')
  const [now, tick] = useState(Date.now)
  const [focus, setFocus] = useState('')
  const version = useRef(0)
  const lock = useRef(false)
  const [paying,setPaying]=useState(false)
  const [shake,setShake]=useState(false)
  const seconds = hold ? Math.max(0, Math.ceil((Date.parse(hold.expiresAt) - now) / 1000)) : 0

  useEffect(() => {
    save('seen', true)
    const timer = setTimeout(() => setSplash(false), 1350)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    save('confirmed', page === 'ticket')
  }, [page])
  useEffect(() => {
    const timer = setTimeout(() => notify(''), 4800)
    return () => clearTimeout(timer)
  }, [message])

  const refresh = useCallback(async () => {
    const request = ++version.current
    try {
      const [catalog,list] = await Promise.all([
        api('/concerts'),
        ['detail','seats','checkout'].includes(page) ? api('/concerts/' + eventId + '/seats') : null,
      ])
      if (request !== version.current) return
      setEvents(catalog)
      if (list) setInventory(list)
      setOffline(false)
    } catch {
      if (request === version.current) setOffline(true)
    }
  }, [eventId,page])

  useEffect(() => {
    let stopped = false
    let timer
    async function poll() {
      await refresh()
      if (!stopped) timer = setTimeout(poll, 3000)
    }
    poll()
    return () => { stopped = true; clearTimeout(timer) }
  }, [refresh])

  useEffect(() => {
    if (page !== 'seats' || busy) return
    const valid = ids.filter(id => inventory.some(s => s.id === id && available(s)))
    if (valid.length !== ids.length) {
      select(valid)
      notify('Some seats were just taken. Your other selections are still here.')
    }
  }, [inventory, ids, page, busy])

  function clearHold() {
    save('hold', null)
    setHold(null)
    select([])
    refresh()
  }
  function returnToMap(reason) {
    clearHold()
    setFocus('')
    go('seats')
    notify(reason)
  }
  useEffect(() => {
    if (!hold) return
    const timer = setInterval(() => tick(Date.now()), 250)
    return () => clearInterval(timer)
  }, [hold])
  useEffect(() => {
    if (hold && !seconds && !busy) returnToMap('Your reservation expired. Please select seats again.')
  }, [hold, seconds, busy])

  async function perform(action) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setShake(false)
    notify('')
    try {
      await action()
    } catch (error) {
      if ([402,409].includes(error.status)) setShake(true)
      if (error.status === 409 && !hold) {
        notify('Another fan reserved one of these seats. Please review your selection.')
        await refresh()
      } else if (hold && [403, 409].includes(error.status)) {
        returnToMap(error.message)
      } else notify(error.message)
    } finally {
      lock.current = false
      setBusy(false)
      setPaying(false)
    }
  }

  const selected = inventory.filter(s => ids.includes(s.id))
  function reserve() {
    perform(async () => {
      const data = await api('/holds', 'POST', { concertId: concert.id, seatIds: ids })
      const next = { ...data, seats: selected, concert }
      save('hold', next)
      setHold(next)
      tick(Date.now())
      go('checkout')
    })
  }
  function cancel() {
    perform(async () => {
      await api('/holds/' + hold.holdId, 'DELETE', undefined, hold.sessionToken)
      returnToMap('Reservation cancelled. Your seats have been released.')
    })
  }
  function pay(paymentResult, customer) {
    perform(async () => {
      setPaying(true)
      const result = await api('/bookings', 'POST', { holdId: hold.holdId, paymentResult }, hold.sessionToken)
      const receipt = { ...result, seats: hold.seats, concert: hold.concert, customer }
      const history = [receipt,...tickets.filter(t=>t.id!==result.id)]
      setTickets(history)
      save('tickets',history)
      save('ticket', receipt)
      setTicket(receipt)
      clearHold()
      go('ticket')
      api('/bookings/' + result.id,'GET',undefined,hold.sessionToken).then(data => {
        const verified = { ...data, concert:hold.concert, customer }
        setTicket(current => current?.id===verified.id ? verified : current)
      }).catch(() => notify('Booking confirmed. Showing your saved receipt.'))
    })
  }
  function nav(next,filter='') {
    if (hold || busy) return
    select([])
    setGenre(filter)
    go(next)
  }
  function home(){nav('home')}
  function open(event,next='detail',category='') {
    ++version.current
    if(event.id!==eventId) setInventory([])
    setEventId(event.id)
    setFocus(category)
    nav(next)
  }
  function view(t) {
    setTicket(t)
    save('ticket',t)
    nav('ticket')
  }
  useEffect(()=>{
    document.title = 'ENCORE · '+ (['detail','seats'].includes(page) && concert ? concert.title :
      ({home:'Your next unforgettable night.',explore:'Explore Events',bookings:'My Bookings',favourites:'Favourites',checkout:'Checkout',ticket:'Ticket'})[page] || 'Events')
  },[page,concert?.title])
  const common = { concert, inventory, busy, offline }
  return <MotionConfig reducedMotion="user">
    <AnimatePresence>{splash && <Splash/>}</AnimatePresence>
    <Header page={page} nav={nav} locked={!!hold||busy}/>
    {offline && <div className="alert">Live availability unavailable. <button onClick={refresh} className="underline">Retry connection</button></div>}
    <motion.main className={shake?'shaking':''} onAnimationEnd={e=>{if(e.target===e.currentTarget)setShake(false)}} key={page} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:0.26}}>
      {page === 'ticket' ? <Confirmation ticket={ticket} home={home}/> :
       page === 'checkout' && hold ? <Checkout {...{hold, seconds, busy, cancel, pay, paying}}/> :
       page === 'bookings' ? <Bookings {...{tickets,view,nav}}/> :
       !concert || (['seats','detail'].includes(page) && inventory[0]?.concertId!==eventId) ? <div className="wrap py-16 animate-pulse"><div className="panel h-80"/><div className="panel h-32 mt-6"/></div> :
       ['home','explore','favourites'].includes(page) ? <Discovery {...{events,page,genre,nav,open,favs,heart,offline}}/> :
       page === 'detail' ? <Home {...common} {...{favs,heart}} book={category=>open(concert,'seats',category)}/> :
       <div className="wrap flow"><button className="back" disabled={busy} onClick={()=>nav("detail")}><ArrowLeft size={17}/>Back to concert</button>
        <MapView {...common} {...{focus, selected, reserve}} toggle={id => select(old => old.includes(id) ? old.filter(x => x !== id) : [...old,id])}/>
       </div>}
    </motion.main><Footer/>
    {message && <div role="alert" className="toast"><CircleAlert size={19}/>{message}<button aria-label="Dismiss" onClick={() => notify('')}><X size={18}/></button></div>}
  </MotionConfig>
}
createRoot(document.getElementById('root')).render(<App/>)



