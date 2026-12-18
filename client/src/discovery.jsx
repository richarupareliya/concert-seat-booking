import {Favourite, art} from './art'
import {useState} from 'react'
import {Heart, ArrowRight, Search, CalendarDays, MapPin, Ticket, Compass, House, Music2} from 'lucide-react'
import {money} from './api'
import {Home} from './views'
import {Logo} from './Logo'

const date = value => new Date(value).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})
const links = [['home','Home',House],['explore','Explore Events',Compass],['bookings','My Bookings',Ticket],['favourites','Favourites',Heart]]

export function Header({page,nav,locked}) {
  return <header><div className="wrap flex items-center justify-between">
    <button disabled={locked} onClick={()=>nav('home')} aria-label="ENCORE home"><Logo/></button>
    <nav>{links.map(([key,label,Icon])=><button key={key} disabled={locked} aria-current={page===key?'page':undefined} onClick={()=>nav(key)}><Icon size={17}/>{label}</button>)}</nav>
    <span className="demo">Demo</span>
  </div></header>
}
export function Footer() {
  return <footer><div className="wrap">
    <div><Logo/><p className="mt-2">Your next unforgettable night.</p></div>
    <div><strong>Demo events · Simulated payments</strong>
    <p>All concerts are fictional. No money is charged.</p>
    <p>Cancel unpaid holds at checkout within five minutes. Confirmed demo tickets are final.</p></div>
  </div></footer>
}
function Card({event,open,offline,...props}) {
  return <article className="show">
    <button className="poster" style={art(event.id)} onClick={()=>open(event)} aria-label={'Details for '+event.artist}><span>{event.genre}</span></button>
    <Favourite {...props} event={event}/>
    <div className="p-5">
      <button className="text-left mb-3" onClick={()=>open(event)}><h3>{event.artist}</h3><div className="text-violet-300">{event.name}</div></button>
      <div className="meta"><CalendarDays/>{date(event.startsAt)}</div>
      <div className="meta"><MapPin/>{event.venue}, {event.city}</div>
      <div className="cardBottom"><div>From <b>{money(event.startingPrice)}</b>
        <small className="block">{event.available ? event.available+' available' : event.sold===event.capacity?'Sold out':'All seats held'}</small></div>
        <button className="secondary" disabled={!event.available||offline} onClick={()=>open(event,'seats')}>Book Now <ArrowRight size={16}/></button>
      </div>
    </div>
  </article>
}
export function Discovery({page,events,nav,genre,...props}) {
  const [query,search]=useState('')
  const [music,setMusic]=useState(genre)
  const [city,setCity]=useState('')
  const [price,setPrice]=useState('')
  const [sort,setSort]=useState('date')
  const genres=[...new Set(events.map(e=>e.genre))]
  const cities=[...new Set(events.map(e=>e.city))]
  const filtered=events.filter(e=>page==='favourites'?props.favs.includes(e.id):
    e.title.toLowerCase().includes(query.trim().toLowerCase()) && (!music||music===e.genre) &&
    (!city||city===e.city) && (!price||e.startingPrice<=Number(price)))
  if(sort!=='date') filtered.sort((a,b)=>(a.startingPrice-b.startingPrice)*(sort==='low'?1:-1))
  const grid=list=><div className="shows">{list.map(e=><Card key={e.id} event={e} {...props}/>)}</div>
  if(page==='home') {
    const featured=events.find(e=>e.id===1)
    const upcoming=events.filter(e=>e.id!==1).slice(0,3)
    const trending=[...events].sort((a,b)=>b.sold-a.sold||b.id-a.id).slice(0,3)
    return <>
      <Home {...props} concert={featured} featured book={()=>props.open(featured,'seats')} details={()=>props.open(featured)}/>
      <div className="wrap collections">
        <div className="flex items-center justify-between"><h2>Upcoming concerts</h2><button className="more" onClick={()=>nav('explore')}>View all <ArrowRight size={17}/></button></div>
        {grid(upcoming)}
        <h2>Browse by genre</h2>
        <div className="genres">{genres.map(g=><button className="secondary" key={g} onClick={()=>nav('explore',g)}><Music2 size={16}/>{g}</button>)}</div>
        <h2>Trending events</h2>{grid(trending)}
      </div>
    </>
  }
  return <div className="wrap collections flow">
    <h2>{page==='explore'?'Explore Events':'Favourites'}</h2>
    {page==='explore' && <div className="filters">
      <label><Search size={18}/><input aria-label="Search events" placeholder="Search artist or concert" value={query} onChange={e=>search(e.target.value)}/></label>
      <select aria-label="Genre" value={music} onChange={e=>setMusic(e.target.value)}><option value="">All genres</option>{genres.map(g=><option key={g}>{g}</option>)}</select>
      <select aria-label="City" value={city} onChange={e=>setCity(e.target.value)}><option value="">All cities</option>{cities.map(c=><option key={c}>{c}</option>)}</select>
      <select aria-label="Price" value={price} onChange={e=>setPrice(e.target.value)}><option value="">Any price</option>{[1000,1500,2000].map(p=><option value={p} key={p}>Up to {money(p)}</option>)}</select>
      <select aria-label="Sort" value={sort} onChange={e=>setSort(e.target.value)}><option value="date">Earliest first</option><option value="low">Price ↑</option><option value="high">Price ↓</option></select>
    </div>}
    {filtered.length ? grid(filtered) : <div className="panel my-8">{page==='explore'?'No events match these filters.':'Tap a heart to save a concert here.'}
      <button className="more mt-4" onClick={()=>{search('');setMusic('');setCity('');setPrice('');nav('explore')}}>Explore all events <ArrowRight size={16}/></button></div>}
  </div>
}
export function Bookings({tickets,view,nav}) {
  return <section className="wrap flow"><h2>My Bookings</h2><p className="muted mt-2">Tickets from this browser tab only. Print them before closing the tab.</p>
    {!tickets.length && <button className="primary mt-6" onClick={()=>nav('explore')}>Explore Events</button>}
    {tickets.map(t=><article key={t.id} className="panel my-5 flex flex-wrap items-center justify-between gap-5">
      <div className="min-w-0"><h3>{t.concert.title}</h3><p className="my-2 break-words">{t.seats.map(s=>s.label).join(', ')} · {money(t.total)}</p>
        <p className="muted">Booked {date(t.createdAt)}</p><small className="break-all">Booking ID · {t.id}</small></div>
      <button className="secondary" onClick={()=>view(t)}><Ticket size={18}/>View ticket</button>
    </article>)}
  </section>
}



