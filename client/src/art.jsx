import { Heart } from 'lucide-react'
export const art = id => id === 1 ? {} : {
  backgroundImage:'url(/shows.png)',backgroundSize:'300% 200%',
  backgroundPosition:((id-2)%3*50)+'% '+(id>4?100:0)+'%',
}
export function Favourite({event,favs,heart}) {
  const active=favs.includes(event.id)
  return <button className="heart" aria-pressed={active} aria-label={(active?'Remove from favourites ':'Add to favourites ')+event.artist} onClick={()=>heart(event.id)}><Heart size={20} fill={active?'currentColor':'none'}/></button>
}

