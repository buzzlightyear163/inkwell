import { useId } from 'react'

/** INKWELL mark: a fountain-pen nib with shoulders, breather hole and slit. */
export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <mask id={`nib-${id}`}>
          <rect width="32" height="32" fill="#000" />
          <path
            d="M9.2 1.6H22.8C25.4 1.6 27 3.6 26.7 6.4L26.1 10.2 24.7 11.4 25.7 12.8C25.2 17.6 19.6 24.6 16 30.6 12.4 24.6 6.8 17.6 6.3 12.8L7.3 11.4 5.9 10.2 5.3 6.4C5 3.6 6.6 1.6 9.2 1.6Z"
            fill="#fff"
          />
          <circle cx="16" cy="12.6" r="2.75" fill="#000" />
          <rect x="15.2" y="14.6" width="1.6" height="17" fill="#000" />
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
