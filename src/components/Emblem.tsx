export function Emblem({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`emblem ${compact ? 'compact' : ''}`}>
      <svg viewBox="0 0 220 92" role="img" aria-label="Ste Wrapper">
        <ellipse cx="110" cy="46" rx="102" ry="38" fill="none" stroke="#E11D2E" strokeWidth="2.2" />
        <path
          d="M18 58 C 46 18, 92 10, 148 22"
          fill="none"
          stroke="#E11D2E"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M78 78 C 128 90, 176 74, 204 42"
          fill="none"
          stroke="#E11D2E"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <text
          x="110"
          y="50"
          textAnchor="middle"
          fill="#ffffff"
          fontFamily="Montserrat, sans-serif"
          fontWeight="700"
          fontSize="34"
          letterSpacing="1"
        >
          STE
        </text>
        <text
          x="110"
          y="68"
          textAnchor="middle"
          fill="#E11D2E"
          fontFamily="Montserrat, sans-serif"
          fontWeight="600"
          fontSize="11"
          letterSpacing="3.2"
        >
          WRAPPER
        </text>
      </svg>
      {!compact && <span className="wordmark">WRAPPER · VERONA</span>}
    </div>
  )
}
