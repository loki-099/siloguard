export const formatTime = (value, options = {}) => {
  if (!value) return '--'
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: options.seconds === false ? undefined : '2-digit',
    hour12: true,
  }).format(new Date(value))
}

export const formatDateTime = (value) => {
  if (!value) return '--'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(value))
}

export const formatChartTime = (value) => {
  if (!value) return '--'
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(value))
}

export const formatChartDateTime = (value) => {
  if (!value) return '--'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(value))
}

export const formatAxisDateTime = (value) => {
  if (!value) return '--'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value))
}

export const clamp = (value, min = 0, max = 100) => {
  const number = Number(value)
  if (Number.isNaN(number)) return min
  return Math.min(Math.max(number, min), max)
}

export const normalizePercent = (value) => {
  const number = Number(value)
  if (Number.isNaN(number)) return 0
  return clamp(number > 0 && number <= 1 ? number * 100 : number)
}

export const riskFromIndex = (index, fallback = 'LOW') => {
  const value = normalizePercent(index)
  if (value >= 70) return 'CRITICAL'
  if (value >= 40) return 'MODERATE'
  return fallback?.toUpperCase?.() || 'LOW'
}

export const severityClass = (severity = 'LOW') => {
  const key = severity.toUpperCase()
  if (key === 'HIGH' || key === 'CRITICAL') {
    return 'border-red-400/40 bg-red-500/10 text-red-100 shadow-red-500/10'
  }
  if (key === 'MODERATE' || key === 'MEDIUM') {
    return 'border-amber-300/40 bg-amber-400/10 text-amber-50 shadow-amber-400/10'
  }
  return 'border-emerald-300/40 bg-emerald-400/10 text-emerald-50 shadow-emerald-400/10'
}

export const rangeToDate = (minutes) => {
  const date = new Date()
  date.setMinutes(date.getMinutes() - minutes)
  return date.toISOString()
}

export const getHistoryRange = (minutes) => {
  const end = new Date()
  const start = new Date(end)
  start.setMinutes(start.getMinutes() - minutes)

  return {
    start,
    end,
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    domain: [start.getTime(), end.getTime()],
  }
}
