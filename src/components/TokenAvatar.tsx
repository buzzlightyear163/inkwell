import { useState } from 'react'

function hue(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h % 360
}

export function TokenAvatar({ src, symbol, seed, size = 32 }: { src?: string | null; symbol: string; seed: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  const letters =
    symbol
      .replace(/[^a-z0-9]/gi, '')
      .slice(0, 2)
      .toUpperCase() || '?'
  if (src && !failed) {
    return (
      <img
        className="avatar"
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    )
  }
  const h = hue(seed)
  return (
    <span
      className="avatar avatar-gen"
      style={{ width: size, height: size, ['--h' as string]: h, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {letters}
    </span>
  )
}
