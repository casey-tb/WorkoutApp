const PATHS = {
  minus: 'M4 12H20',
  plus: 'M4 12H20M12 4V20',
  close: 'M6 6 18 18M18 6 6 18',
  drag: 'M4 9H20M4 15H20',
  check: 'M4 12.5 9.5 18 20 6.5',
}

export function Icon({ name, size = 22 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
