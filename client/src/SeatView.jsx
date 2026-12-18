import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X } from 'lucide-react'
import { money } from './api'
import './preview.css'

function perspective(seat) {
  const row = seat.label.charCodeAt(0)-65
  const side = (Number(seat.label.slice(1))-5.5)/4.5
  const distance = {VIP:8,Premium:13,Standard:23}[seat.category]+row*2
  return { distance, side, scale: 1.24 / (1 + (distance-8)*.056) }
}

export function StageScene({seat,concert,zoom,pan}) {
  const {side,scale,distance} = perspective(seat)
  const reduced = useReducedMotion()
  return <div className="arena" aria-hidden="true">
    <motion.div className="rig" animate={{
      x:(-side*13-pan*6)+'%', y:(distance-15)*.32+'%',
      rotateY:side*19, scale:scale*zoom/100,
    }} transition={{duration:reduced?0:.38}}>
      <div className="truss"/>
      {[-1,1].map(n=><div key={n} className={'led '+(n===1?'rightLed':'')}/>)}
      <div className="screen"><span>{concert.artist}</span></div>
      {[0,1,2,3,4,5].map(i=><i className="beam" key={i} style={{left:8+i*16+'%',animationDelay:-i*.72+'s','--angle':(i-2.5)*13+'deg'}}/>)}
      <div className="deck"/>
    </motion.div>
    {[0,1,2].map(layer=><motion.div key={layer} className="audience"
      animate={{x:(-side*3-pan*(2+layer))+'%',bottom:(2-layer*6+(distance-8)*.12)+'%'}}
      transition={{duration:reduced?0:.35}} style={{opacity:.65+layer*.17}}>
      {Array.from({length:42},(_,i)=><i key={i} style={{height:42+(i*31+layer*13)%53+'%'}}/>)}
    </motion.div>)}
  </div>
}

export default function SeatView({selected,concert,close,reserve,offline,busy}) {
  const dialog=useRef(null)
  const [id,choose]=useState(selected[0].id)
  const [zoom,setZoom]=useState(100)
  const [pan,look]=useState(0)
  const seat=selected.find(s=>s.id===id) || selected[0]
  useEffect(()=>{
    const el=dialog.current
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog ref={dialog} className="preview" aria-labelledby="viewHeading" onCancel={close}
    onClick={e=>{if(e.target===dialog.current) close()}}>
    <div>
      <div className="viewBar"><div><small>Illustrative seat view</small><h3 id="viewHeading">{concert.title}</h3></div>
        <button aria-label="Close preview" onClick={close}><X/></button></div>
      <StageScene {...{seat,concert,zoom,pan}}/>
      <div className="controls">
        <button aria-label="Look left" disabled={pan<=-2} onClick={()=>look(pan-1)}><ChevronLeft/></button>
        <button aria-label="Look right" disabled={pan>=2} onClick={()=>look(pan+1)}><ChevronRight/></button>
        <button aria-label="Reset view" onClick={()=>{look(0);setZoom(100)}}>Reset</button>
        <button aria-label="Zoom out" disabled={zoom<=80} onClick={()=>setZoom(zoom-10)}><ZoomOut/></button>
        <output>{zoom}%</output>
        <button aria-label="Zoom in" disabled={zoom>=140} onClick={()=>setZoom(zoom+10)}><ZoomIn/></button>
      </div>
      <div className="viewBar">
        <div><label>Seat <select value={seat.id} aria-label="Preview seat" onChange={e=>{choose(Number(e.target.value));look(0);setZoom(100)}}>
          {selected.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label> {seat.category} · {money(seat.price)}
          <p className="muted text-sm mt-2">Approx. {perspective(seat).distance} m from stage · {selected.length} selected</p></div>
        <button className="primary" disabled={offline||busy} onClick={()=>{close();reserve()}}>Continue Booking <ArrowRight size={16}/></button>
      </div>
    </div>
  </dialog>
}

