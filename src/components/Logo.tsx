import { useId } from 'react'

/** INKWELL mark: a fountain-pen nib with breather hole and slit. */
export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <mask id={`nib-${id}`}>
          <rect width="32" height="32" fill="#000" />
          <path d="M16 30.5 5.2 14.6C4.6 9.4 8.6 4 16 1.5c7.4 2.5 11.4 7.9 10.8 13.1Z" fill="#fff" />
          <circle cx="16" cy="13.2" r="2.9" fill="#000" />
          <rect x="15.15" y="15.6" width="1.7" height="15.5" fill="#000" />
        </mask>
      </defs>
      <rect width="32" height="32" fill="currentColor" mask={`url(#nib-${id})`} />
    </svg>
  )
}

export function Wordmark({ size = 28 }: { size?: number }) {
  return (
    <span className="wordmark">
      <Mark size={size} className="wordmark-mark" />
      <span className="wordmark-text">INKWELL</span>
    </span>
  )
}
