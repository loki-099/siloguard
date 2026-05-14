import { AlertTriangle } from 'lucide-react'
import { formatDateTime, severityClass } from '../utils/formatters'

export const AlertsPanel = ({ alerts }) => (
  <section className="rounded-3xl border border-white/10 bg-white/[0.055] p-6 shadow-2xl shadow-slate-950/30 backdrop-blur-xl">
    <div className="mb-5 flex items-center justify-between">
      <div>
        <p className="text-sm uppercase tracking-[0.22em] text-cyan-200/70">Recent Alerts</p>
        <h2 className="mt-1 text-2xl font-semibold text-white">Risk Events</h2>
      </div>
      <AlertTriangle className="size-6 text-amber-200" />
    </div>

    <div className="grid gap-3">
      {alerts.length ? (
        alerts.map((alert, index) => (
          <article
            key={`${alert.created_at}-${index}`}
            className={`rounded-2xl border p-4 shadow-lg ${severityClass(alert.severity)}`}
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-semibold uppercase tracking-[0.2em]">
                {alert.severity || 'LOW'}
              </span>
              <time className="text-xs text-slate-300">{formatDateTime(alert.created_at)}</time>
            </div>
            <h3 className="mt-2 font-semibold text-white">{alert.title}</h3>
            <p className="mt-1 text-sm text-slate-300">{alert.message}</p>
          </article>
        ))
      ) : (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-sm text-slate-400">
          No alerts received yet.
        </div>
      )}
    </div>
  </section>
)
