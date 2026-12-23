export default function Scope() {
  return (
    <svg className="scope" viewBox="-345 -138 690 276" aria-hidden="true">
      <defs>
        <pattern id="mesh" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 24V0H24" fill="none" stroke="#65dbb5" strokeWidth=".65" opacity=".28" />
          <circle r="1.4" fill="#67bda9" opacity=".45" />
        </pattern>
        <radialGradient id="glow">
          <stop stopColor="#126b62" />
          <stop offset="1" stopColor="#0e3438" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-345" y="-138" width="690" height="276" fill="url(#mesh)" />
      <circle r="245" fill="url(#glow)" />
      <g stroke="#6ae3c1" fill="none">
        {[29, 58, 87, 116, 145, 174, 203, 232, 261].map((r) => (
          <circle
            key={r}
            r={r}
            opacity={r % 58 === 0 ? 0.42 : 0.23}
            strokeDasharray={r % 58 === 0 ? 'none' : '2 4'}
          />
        ))}
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} transform={'rotate(' + 15 * i + ')'} d="M0 0H270" opacity=".15" />
        ))}
        {Array.from({ length: 120 }, (_, i) => (
          <path
            key={i}
            transform={'rotate(' + 3 * i + ')'}
            d={i % 5 === 0 ? 'M164 0H174' : 'M170 0H174'}
            opacity=".72"
          />
        ))}
      </g>
      {Array.from({ length: 84 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + (-111 + i) + ')'}
          d="M0 0H231"
          stroke="#60ffbe"
          strokeWidth="4.2"
          opacity={0.001 + (i * i) / 24000}
        />
      ))}
      <path d="M0 0L205 -109" stroke="#8dffd1" strokeWidth="2" />
      {[
        [0, 0],
        [-57, -61],
        [-128, 44],
        [75, 62],
        [115, -61],
        [196, 37],
        [-209, -50],
        [32, -74],
        [-12, 107],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`} fill={i % 3 === 1 ? '#ffcc74' : '#80ffcb'}>
          <circle r={i % 3 === 1 ? 12 : 9} opacity=".18" />
          <circle r={i % 3 === 1 ? 5 : 3.5} />
        </g>
      ))}
    </svg>
  )
}
