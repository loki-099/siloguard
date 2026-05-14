import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatAxisDateTime, formatChartDateTime } from '../utils/formatters'

const lines = [
  { key: 'temperature', name: 'Temperature', color: '#38bdf8' },
  { key: 'humidity', name: 'Humidity', color: '#a78bfa' },
  { key: 'gas_value', name: 'MQ135', color: '#fb7185' },
  { key: 'soil_moisture', name: 'Grain Moisture (%)', color: '#34d399' },
]

const tooltipStyle = {
  background: 'rgba(15, 23, 42, 0.94)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 16,
  color: '#f8fafc',
}

export const MonitoringChart = ({
  title,
  subtitle,
  data,
  meta,
  compact = false,
  xAxisKey = 'liveTime',
  xAxisType = 'category',
  xAxisDomain,
  children,
}) => (
  <section className="rounded-3xl border border-white/10 bg-white/[0.055] p-5 shadow-2xl shadow-slate-950/30 backdrop-blur-xl sm:p-6">
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div>
        <p className="text-sm uppercase tracking-[0.22em] text-cyan-200/70">{subtitle}</p>
        <h2 className="mt-1 text-2xl font-semibold text-white">{title}</h2>
        {meta ? <p className="mt-2 text-sm text-slate-400">{meta}</p> : null}
      </div>
      {children}
    </div>

    <div className={`${compact ? 'h-72' : 'h-80'} w-full`}>
      {data.length ? (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 10 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="4 8" />
            <XAxis
              dataKey={xAxisKey}
              type={xAxisType}
              domain={xAxisDomain}
              stroke="#94a3b8"
              tick={{ fontSize: 12 }}
              minTickGap={compact ? 22 : 34}
              height={compact ? 34 : 48}
              interval="preserveStartEnd"
              tickFormatter={xAxisType === 'number' ? formatAxisDateTime : undefined}
            />
            <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} width={52} />
            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={{ color: '#bae6fd' }}
              labelFormatter={xAxisType === 'number' ? formatChartDateTime : undefined}
            />
            <Legend iconType="circle" wrapperStyle={{ color: '#cbd5e1', paddingTop: 12 }} />
            {lines.map((line) => (
              <Line
                key={line.key}
                type="monotone"
                dataKey={line.key}
                name={line.name}
                stroke={line.color}
                strokeWidth={2.5}
                dot={data.length <= 12}
                activeDot={{ r: 5 }}
                connectNulls
                isAnimationActive
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="grid h-full place-items-center rounded-2xl border border-dashed border-white/10 bg-white/[0.035] text-center">
          <div>
            <p className="text-base font-medium text-slate-200">No sensor records in this range</p>
            <p className="mt-2 text-sm text-slate-500">Choose a wider time window or wait for new sensor logs.</p>
          </div>
        </div>
      )}
    </div>
  </section>
)
