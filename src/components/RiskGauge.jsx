import { normalizePercent, riskFromIndex } from '../utils/formatters'

export const RiskGauge = ({ value, level }) => {
  const percent = normalizePercent(value)
  const risk = riskFromIndex(percent, level)
  const color = risk === 'CRITICAL' ? '#fb7185' : risk === 'MODERATE' ? '#facc15' : '#34d399'
  const glow = risk === 'CRITICAL' ? '#fb718533' : risk === 'MODERATE' ? '#facc1530' : '#34d39930'

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.055] p-6 shadow-2xl shadow-slate-950/30 backdrop-blur-xl">
      <div className="absolute inset-x-10 top-14 h-28 rounded-full blur-3xl" style={{ backgroundColor: glow }} />

      <div className="relative flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-cyan-200/70">Mold Risk Index</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">Storage Safety Gauge</h2>
        </div>
        <span
          className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm font-semibold text-slate-100 shadow-lg"
          style={{ boxShadow: `0 0 28px ${glow}` }}
        >
          {risk}
        </span>
      </div>

      <div className="relative mx-auto mt-8 max-w-xl">
        <svg
          viewBox="0 0 240 132"
          className="h-auto w-full"
          role="img"
          aria-label={`Mold Risk Index ${Math.round(percent)} percent ${risk}`}
        >
          <path
            d="M 30 116 A 90 90 0 0 1 210 116"
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d="M 30 116 A 90 90 0 0 1 210 116"
            fill="none"
            stroke={color}
            strokeWidth="22"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={`${percent} 100`}
            className="transition-all duration-700 ease-out"
            style={{ filter: `drop-shadow(0 0 16px ${glow})` }}
          />
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-3 text-center">
          <p className="text-5xl font-semibold leading-none text-white">{Math.round(percent)}%</p>
          <p className="mt-2 text-sm font-semibold uppercase tracking-[0.18em]" style={{ color }}>
            {risk}
          </p>
        </div>

        {/* <div className="mt-3 flex justify-between px-4 text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
          <span>Low</span>
          <span>Moderate</span>
          <span>Critical</span>
        </div> */}
      </div>
    </section>
  )
}
