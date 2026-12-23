// A terrain of overlapping survey lines. Mask each row behind the next ridge.
const peaks = [
  [170, 18, 56, 100, 16],
  [392, 14, 125, 96, 13],
  [605, 9, 82, 89, 12],
  [535, 34, 57, 115, 12],
  [272, 32, 43, 92, 12],
]
function height(x, z) {
  const rise = peaks.reduce(
    (sum, [cx, cz, h, w, d]) =>
      sum + h * Math.exp(-(((x - cx + (z - cz) * 2.6) / w) ** 2 + ((z - cz) / d) ** 2)),
    0,
  )
  return 133 + z * 2.1 - rise + 4 * Math.sin(x / 38 + z / 7) + 2 * Math.cos(x / 21 - z / 5)
}
const lines = Array.from({ length: 46 }, (_, z) =>
  Array.from({ length: 151 }, (_, i) => i * 5 + ',' + height(i * 5, z).toFixed(1)).join(' '),
)
export default function Terrain() {
  return (
    <svg className="terrain" viewBox="0 0 700 222" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="currentColor" opacity=".22" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dots)" />
      {lines.map((points, i) => (
        <polygon
          key={i}
          points={points + ' 750,240 0,240'}
          fill="var(--sky)"
          stroke="currentColor"
          strokeOpacity={0.44 + i / 120}
          strokeWidth=".95"
        />
      ))}
      {[167, 391, 592].map((x, i) => {
        const y = Math.min(...lines.map((_, z) => height(x, z)))
        return (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M0 0V135" stroke="currentColor" strokeDasharray="3 4" opacity=".6" />
            <circle r={i === 1 ? 14 : 10} fill="currentColor" opacity=".14" />
            <circle r={i === 1 ? 6 : 5} fill="currentColor" stroke="var(--panel)" strokeWidth="2" />
          </g>
        )
      })}
    </svg>
  )
}
