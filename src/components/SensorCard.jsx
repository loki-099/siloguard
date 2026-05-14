import { formatTime } from '../utils/formatters'

export const SensorCard = ({ title, value, unit, icon: Icon, tone, updatedAt, active, pulse = false }) => {
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.055] p-5 shadow-2xl shadow-slate-950/30 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-cyan-300/30">
      <div className={`absolute inset-x-0 top-0 h-1 ${tone}`} />
      <div className="absolute -right-10 -top-10 size-28 rounded-full bg-cyan-400/10 blur-3xl transition group-hover:bg-cyan-300/20" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <div className="mt-3 flex items-end gap-2">
            <span className={`${pulse ? 'animate-soft-pop' : ''} text-3xl font-semibold text-white`}>
              {value ?? '--'}
            </span>
            {unit ? <span className="pb-1 text-sm text-slate-400">{unit}</span> : null}
          </div>
        </div>
        <div className="grid size-11 place-items-center rounded-2xl border border-white/10 bg-white/10 text-cyan-100">
          <Icon className="size-5" />
        </div>
      </div>

      <div className="relative mt-5 flex items-center justify-between text-xs text-slate-400">
        <span>Updated {formatTime(updatedAt)}</span>
        {typeof active === 'boolean' ? (
          <span className={`rounded-full px-2.5 py-1 font-medium ${active ? 'bg-emerald-400/15 text-emerald-200' : 'bg-slate-500/15 text-slate-300'}`}>
            {active ? 'ON' : 'OFF'}
          </span>
        ) : null}
      </div>
    </article>
  )
}
