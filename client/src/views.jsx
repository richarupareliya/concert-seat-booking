import SeatView from './SeatView'
import { Eye, LockKeyhole } from 'lucide-react'
import { Logo } from './Logo'
import { Favourite, art } from './art'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarDays, Clock3, MapPin, Ticket, ArrowRight, ArrowUpRight, Crown, Gem, Star, Check, Printer, Timer, Music2, X } from 'lucide-react'
import { money, available, categories } from './api'

const icons = [Crown, Gem, Star]
const total = seats => seats.reduce((sum, seat) => sum + seat.price, 0)
const count = seats => seats.filter(available).length

export function Splash() {
  return <motion.div className="splash" exit={{opacity:0}} transition={{duration:.32}}>
    <motion.div initial={{scale:.72,opacity:0}} animate={{scale:1.25,opacity:1}}><Logo/><p className="mt-4 text-sm text-violet-200">Your next unforgettable night.</p></motion.div>
  </motion.div>
}
function Details({concert}) {
  const date = new Date(concert.startsAt)
  const timeZone = 'Asia/Kolkata'
  return <div className="details">
    <span><CalendarDays/>{date.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone})}</span>
    <span><Clock3/>{date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone})} IST</span>
    <span><MapPin/>{concert.venue ? concert.venue+', '+concert.city : 'Venue to be announced'}</span>
  </div>
}
export function Home({concert, inventory=[], book, offline, featured, details, favs, heart}) {
  const [title, subtitle] = concert.title.split(' - ')
  const free = inventory.filter(available)
  const left = featured ? concert.available : free.length
  return <>
    <section className="hero">
      <motion.div className={"scene "+(concert.id!==1?"artistScene":"")} style={art(concert.id)} animate={{scale:[1,1.035,1],rotateY:[0,-1,0]}} transition={{duration:19,repeat:Infinity,ease:'easeInOut'}}/>
      <div className="wrap relative">
        <div className="badge"><Music2 size={15}/> {featured ? "Featured concert" : concert.genre} · Demo</div>
        <h1 className={concert.id===1?"afterglow":undefined}>{title}</h1><div className="subtitle">{subtitle}</div>
        <Details concert={concert}/>{!featured && <p className="description">{concert.description}</p>}
        <div className="flex gap-6 items-center flex-wrap">
          <button className="primary" disabled={offline || !left} onClick={() => book('')}>{left?'Book Now':concert.sold===concert.capacity?'Sold out':'All seats held'} <ArrowRight size={20}/></button>
          {left>0 && <div className="from">From {money(concert.startingPrice)} <strong>{left} available</strong></div>}
          <Favourite event={concert} favs={favs} heart={heart}/>
          {featured && <button className="more" onClick={details}>Event details <ArrowUpRight size={17}/></button>}
        </div>
      </div>
    </section>
    {!featured && <section className="wrap tiers">
      <div className="flex items-center justify-between gap-2 mb-5"><h2>Ticket categories</h2><span className="live"><i className="dot"/>{offline ? 'Offline' : free.length + ' seats available'}</span></div>
      <div className="grid md:grid-cols-3 gap-4">{categories.map((cat,i) => {
        const seats = inventory.filter(s => s.category === cat)
        const Icon = icons[i]
        if (!seats.length) return null
        return <button key={cat} className={'tier '+cat} onClick={() => book(cat)} disabled={offline || !count(seats)}>
          <div className="flex items-center gap-3"><span className="icon"><Icon size={22}/></span><h3>{cat}</h3><ArrowUpRight className="ml-auto" size={19}/></div>
          <div className="flex justify-between items-end mt-6"><strong>{money(seats[0].price)}</strong><span>{count(seats)} of {seats.length} left</span></div>
        </button>
      })}</div>
    </section>}
  </>
}

function Summary({seats, toggle, amount = total(seats), children}) {
  return <aside className="panel summary">
    <h3>Order summary</h3>
    {!seats.length && <p className="muted my-6">Select seats on the map to get started.</p>}
    {categories.map(cat => {
      const group = seats.filter(s => s.category === cat)
      return group.length > 0 && <div key={cat} className="my-5">
        <div className="flex justify-between"><span>{cat} × {group.length}</span>{money(total(group))}</div>
        <div className="flex flex-wrap gap-2 mt-2">{group.map(s => toggle ?
          <button key={s.id} className="chip" onClick={() => toggle(s.id)} aria-label={'Remove '+s.label}>{s.label} <X size={13}/></button> :
          <span className="chip" key={s.id}>{s.label}</span>)}</div>
      </div>
    })}
    <div className="sum"><span>Total · {seats.length} {seats.length === 1 ? 'seat' : 'seats'}</span><strong>{money(amount)}</strong></div>
    {children}
  </aside>
}

export function MapView({focus, inventory, selected, reserve, toggle, busy, offline, concert}) {
  const [preview,show]=useState(false)
  useEffect(()=>{if(!selected.length) show(false)},[selected.length])
  const viewButton = selected.length>0 && <button className="secondary" disabled={busy} onClick={()=>show(true)}><Eye size={17}/>View from Seat</button>
  useEffect(() => {
    if (!focus) return
    const frame = requestAnimationFrame(() => document.getElementById(focus)?.scrollIntoView({block:'center'}))
    return () => cancelAnimationFrame(frame)
  }, [focus])
  return <>
    {preview && selected.length>0 && <SeatView {...{selected,concert,reserve,offline,busy}} close={()=>show(false)}/>}
    <h2>Choose your seats</h2><p className="muted mt-1">{concert.title} · {count(inventory)} available</p>
    <div className="columns">
      <section className="panel map">
        <div className="legend">{['Available','Selected','Held','Sold'].map(state => <span key={state}><i className={state.toUpperCase()}/>{state}</span>)}</div>
        <div className="stage">STAGE</div>
        {categories.map(cat => {
          const group = inventory.filter(s => s.category === cat)
          const rows = [...new Set(group.map(s => s.label[0]))]
          return <div id={cat} key={cat} className={'blockSeats '+cat+(focus === cat ? ' focusTier' : '')}>
            <div className="sectionName">{cat} · {money(group[0].price)}</div>
            {rows.map(row => <div className="seatRow" key={row}>
              {group.filter(s=>s.label[0] === row).map(seat => {
                const active = selected.some(s => s.id === seat.id)
                const label = seat.label+' '+cat+' '+money(seat.price)+' '+seat.status
                return <button key={seat.id} title={label} aria-label={label} aria-pressed={active}
                  disabled={busy || !available(seat)} className={active ? 'SELECTED' : seat.status}
                  onClick={() => toggle(seat.id)}>{seat.label}</button>
              })}
            </div>)}
          </div>
        })}
      </section>
      {selected.length > 0 && <div className="mobileTotal">
        <span>{selected.length} selected · {money(total(selected))}</span>{viewButton}
        <button className="secondary" onClick={() => document.querySelector('.summary').scrollIntoView({block:'center',behavior:'smooth'})}>Review <ArrowRight size={16}/></button>
      </div>}
      <Summary seats={selected} toggle={busy ? null : toggle}>
        {viewButton && <div className="mb-3 text-center">{viewButton}</div>}
        <button className="primary w-full" disabled={busy || offline || !selected.length} onClick={reserve}>{busy ? 'Reserving…' : 'Reserve seats'} <ArrowRight size={18}/></button>
        <p className="muted text-center mt-3 text-sm">Seats are held for 5 minutes at checkout.</p>
      </Summary>
    </div>
  </>
}

export function Checkout({hold, seconds, busy, cancel, pay, paying}) {
  const [result, choose] = useState('success')
  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    pay(result, {name:data.get('name').trim(), email:data.get('email').trim()})
  }
  return <div className="wrap flow">
    <div className="flex justify-between items-center gap-3"><div><h2>Checkout</h2><span className="locked"><LockKeyhole size={15}/>Seats reserved</span></div>
      <div className={'timer '+(seconds < 60 ? 'urgent':'')}><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" stroke="#ffffff22" fill="none" strokeWidth="3"/><circle cx="20" cy="20" r="17" pathLength="300" strokeDasharray="300" strokeDashoffset={300-seconds} stroke="currentColor" strokeWidth="3" fill="none"/></svg> {String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')} left</div>
    </div>
    <p className="muted mt-2">{hold.concert.title}</p>
    <form onSubmit={submit} className="columns">
      <div className="panel form">
        <h3>Ticket holder</h3>
        <label>Full name<input required name="name" autoComplete="name" pattern=".*\S.*" maxLength={100} placeholder="Your full name"/></label>
        <label>Email address<input required type="email" name="email" autoComplete="email" placeholder="you@example.com"/></label>
        <p className="muted text-sm mt-3">Details stay in this tab. No email will be sent.</p>
        <h3 className="mt-8">Simulated payment</h3>
        <p className="muted mt-1">Choose a test outcome. No money will be charged.</p>
        <div className="flex gap-3 mt-4">{['success','failed'].map(value => <label className="option" key={value}>
          <input type="radio" name="result" checked={result===value} disabled={busy} onChange={()=>choose(value)}/>{value==='success'?'Success':'Failure'}
        </label>)}</div>
      </div>
      <Summary seats={hold.seats}>
        <button type="submit" disabled={busy || !seconds} className="primary w-full">{paying?<><span className="processing"/>Processing…</>:<>Simulate payment <ArrowRight size={18}/></>}</button>
        <button type="button" className="back mx-auto mt-5" disabled={busy} onClick={cancel}>Cancel reservation</button>
      </Summary>
    </form>
  </div>
}

export function Confirmation({ticket, home}) {
  return <div className="wrap receipt">
    <motion.div initial={{scale:0}} animate={{scale:1}} className="check"><Check size={34}/></motion.div>
    {Array.from({length:24},(_,i)=><motion.i key={i} className="confetti" style={{background:['#ac70ff','#ff73c3','#48dcff'][i%3]}}
      animate={{x:Math.cos(i*2.4)*(75+i*6),y:[0,-65-i*3,120],rotate:i*51,opacity:[1,1,0]}} transition={{duration:1.6,delay:i*.018}}/>)}
    <h2>Booking confirmed!</h2><p className="muted">Demo ticket · Simulated payment</p>
    <motion.div initial={{y:45,rotateX:12,rotateY:-6,opacity:0}} animate={{y:0,rotateX:0,rotateY:0,opacity:1}} transition={{type:"spring",stiffness:135,damping:19}} className="panel ticket">
      <div className="stub"><Logo/><Ticket/></div>
      <h3>{ticket.concert.title}</h3><Details concert={ticket.concert}/>
      <p>{ticket.customer.name}</p><p className="muted">{ticket.customer.email}</p>
      <div className="my-5"><small>Booking ID</small><p className="break-all">{ticket.id}</p></div>
      <Summary seats={ticket.seats} amount={ticket.total}/>
    </motion.div>
    <div className="actions flex justify-center gap-3 flex-wrap"><button className="primary" onClick={()=>window.print()}><Printer size={18}/>Print ticket</button><button className="secondary" onClick={home}>Return home</button></div>
  </div>
}




