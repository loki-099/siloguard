import { useEffect, useMemo, useState } from 'react'
import { BellRing, Droplets, Fan, Gauge, Thermometer, Waves } from 'lucide-react'
import { ActuatorControls } from './components/ActuatorControls'
import { AlertsPanel } from './components/AlertsPanel'
import { MonitoringChart } from './components/Charts'
import { Navbar } from './components/Navbar'
import { RiskGauge } from './components/RiskGauge'
import { SensorCard } from './components/SensorCard'
import { SkeletonCard } from './components/Skeleton'
import { Toast } from './components/Toast'
import { useSiloGuardData } from './hooks/useSiloGuardData'

const numberValue = (value, digits = 1) => {
  if (value === null || value === undefined) return null
  const number = Number(value)
  if (Number.isNaN(number)) return value
  return Number.isInteger(number) ? number : number.toFixed(digits)
}

const temperatureTone = (value) => {
  const temp = Number(value)
  if (temp >= 34) return 'bg-red-400'
  if (temp >= 29) return 'bg-amber-300'
  return 'bg-cyan-300'
}

function App() {
  const {
    alerts,
    actuators,
    changeHistoryWindow,
    connectionStatus,
    currentData,
    history,
    historyDomain,
    historyLoading,
    historyWindow,
    historyWindows,
    isSupabaseConfigured,
    livePoints,
    loading,
    toast,
    updateActuator,
  } = useSiloGuardData()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(interval)
  }, [])

  const formattedNow = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(now)

  const historyMeta = useMemo(() => {
    if (!history.length) return `No records found for the last ${historyWindow.label.toLowerCase()}.`

    const first = history[0]
    const latest = history[history.length - 1]
    const formatRangeTime = (value) =>
      new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date(value))

    return `${history.length} records from ${formatRangeTime(first.timestamp)} to ${formatRangeTime(latest.timestamp)}. Latest: ${numberValue(latest.temperature)} deg C, ${numberValue(latest.humidity)}% RH, MQ135 ${numberValue(latest.gas_value, 0)}, moisture ${numberValue(latest.soil_moisture, 0)}%.`
  }, [history, historyWindow.label])

  const cards = [
    {
      title: 'Temperature',
      value: numberValue(currentData.temperature),
      unit: 'deg C',
      icon: Thermometer,
      tone: temperatureTone(currentData.temperature),
    },
    {
      title: 'Humidity',
      value: numberValue(currentData.humidity),
      unit: '%',
      icon: Droplets,
      tone: 'bg-violet-300',
    },
    {
      title: 'MQ135 Gas Value',
      value: numberValue(currentData.gas_value, 0),
      unit: 'ADC',
      icon: Waves,
      tone: 'bg-rose-300',
    },
    {
      title: 'Grain Moisture',
      value: numberValue(currentData.soil_moisture, 0),
      unit: '%',
      icon: Gauge,
      tone: 'bg-emerald-300',
    },
    {
      title: 'Fan Status',
      value: currentData.fan_status ? 'ON' : 'OFF',
      icon: Fan,
      tone: currentData.fan_status ? 'bg-cyan-300' : 'bg-slate-500',
      active: Boolean(currentData.fan_status),
    },
    {
      title: 'Buzzer Status',
      value: currentData.buzzer_status ? 'ON' : 'OFF',
      icon: BellRing,
      tone: currentData.buzzer_status ? 'bg-amber-300' : 'bg-slate-500',
      active: Boolean(currentData.buzzer_status),
    },
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.18),transparent_34%),radial-gradient(circle_at_80%_20%,rgba(244,114,182,0.12),transparent_30%),linear-gradient(135deg,#020617_0%,#0f172a_54%,#111827_100%)]" />
      <Navbar connectionStatus={connectionStatus} now={formattedNow} />
      <Toast alert={toast} />

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {!isSupabaseConfigured ? (
          <div className="rounded-3xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-50">
            Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to your environment to enable realtime data.
          </div>
        ) : null}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, index) => <SkeletonCard key={index} />)
            : cards.map((card) => (
                <SensorCard key={card.title} {...card} updatedAt={currentData.updated_at} pulse />
              ))}
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <RiskGauge value={currentData.mold_risk_index} level={currentData.mold_risk_level} />
          <MonitoringChart
            title="Live Monitoring Chart"
            subtitle="Latest 30 realtime points"
            data={livePoints}
            compact
            xAxisKey="liveTime"
          />
        </section>

        <MonitoringChart
          title="Historical Sensor Logs"
          subtitle={`Sensor history - last ${historyWindow.label.toLowerCase()}`}
          meta={historyMeta}
          data={history}
          xAxisKey="timestampMs"
          xAxisType="number"
          xAxisDomain={history.length > 1 ? ['dataMin', 'dataMax'] : historyDomain}
        >
          <div className="flex flex-wrap gap-2">
            {historyWindows.map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={() => changeHistoryWindow(option)}
                className={`rounded-full border px-3 py-2 text-sm transition ${
                  historyWindow.label === option.label
                    ? 'border-cyan-300 bg-cyan-300/15 text-cyan-100 shadow-lg shadow-cyan-500/10'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-cyan-300/40'
                }`}
              >
                {option.label}
              </button>
            ))}
            {historyLoading ? <span className="px-2 py-2 text-sm text-slate-400">Loading...</span> : null}
          </div>
        </MonitoringChart>

        <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <ActuatorControls actuators={actuators} onUpdate={updateActuator} />
          <AlertsPanel alerts={alerts} />
        </section>

        <footer className="pb-4 text-center text-xs text-slate-500">
          ESP32 + Supabase Realtime telemetry pipeline
        </footer>
      </main>
    </div>
  )
}

export default App
