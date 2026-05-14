import { AlertTriangle } from 'lucide-react'
import { severityClass } from '../utils/formatters'

export const Toast = ({ alert }) => {
  if (!alert) return null

  return (
    <div className={`fixed right-4 top-24 z-50 max-w-sm rounded-2xl border p-4 shadow-2xl backdrop-blur-xl ${severityClass(alert.severity)}`}>
      <div className="flex gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-white">{alert.title}</p>
          <p className="mt-1 text-sm text-slate-200">{alert.message}</p>
        </div>
      </div>
    </div>
  )
}
