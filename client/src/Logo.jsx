import { useId } from 'react'

export function Logo() {
  const gradient = useId()
  return <span className="brand">
    <svg className="encoreMark" viewBox="0 0 64 52" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="4" y1="9" x2="59" y2="41">
          <stop stopColor="#783aff"/><stop offset=".48" stopColor="#b34cff"/><stop offset="1" stopColor="#ff51b9"/>
        </linearGradient>
      </defs>
      <g fill={'url(#'+gradient+')'}>
        <path d="M5 14Q5 5 14 5H53L45 14H14V38H53L45 47H14Q5 47 5 38Z"/>
        <path d="M11 22H27L23 30H11Z"/>
        {[12,24,32,18,9].map((height,i)=>
          <rect key={i} x={28+i*7} y={26-height/2} width="4.5" height={height} rx="2.25"
            style={{animationDelay:i*90+'ms'}}/>)}
      </g>
    </svg>
    ENCORE
  </span>
}
