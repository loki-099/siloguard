import { BellRing, Fan, Gauge } from 'lucide-react'

const Toggle = ({ checked, disabled, onChange, label, icon: Icon }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className="flex w-full items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.055] p-4 text-left transition hover:border-cyan-300/30 disabled:cursor-not-allowed disabled:opacity-45"
  >
    <span className="flex items-center gap-3 text-slate-100">
      <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-cyan-100">
        <Icon className="size-5" />
      </span>
      <span>
        <span className="block font-medium">{label}</span>
        <span className="text-xs text-slate-400">{checked ? 'Enabled' : 'Disabled'}</span>
      </span>
    </span>
    <span className={`relative h-7 w-12 rounded-full transition ${checked ? 'bg-cyan-300' : 'bg-slate-700'}`}>
      <span className={`absolute top-1 size-5 rounded-full bg-slate-950 transition ${checked ? 'left-6' : 'left-1'}`} />
    </span>
  </button>
)

export const ActuatorControls = ({ actuators, onUpdate }) => {
  const autoMode = Boolean(actuators.auto_mode)

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.055] p-6 shadow-2xl shadow-slate-950/30 backdrop-blur-xl">
      <div className="mb-5">
        <p className="text-sm uppercase tracking-[0.22em] text-cyan-200/70">Actuator Control</p>
        <h2 className="mt-1 text-2xl font-semibold text-white">ESP32 Commands</h2>
      </div>
      <div className="grid gap-3">
        <Toggle checked={Boolean(actuators.auto_mode)} label="Auto Mode" icon={Gauge} onChange={(value) => onUpdate('auto_mode', value)} />
        <Toggle checked={Boolean(actuators.fan)} disabled={autoMode} label="Fan" icon={Fan} onChange={(value) => onUpdate('fan', value)} />
        <Toggle checked={Boolean(actuators.buzzer)} disabled={autoMode} label="Buzzer" icon={BellRing} onChange={(value) => onUpdate('buzzer', value)} />
      </div>
      {autoMode ? <p className="mt-4 text-sm text-slate-400">Manual fan and buzzer controls are locked while auto mode is active.</p> : null}
    </section>
  )
}
