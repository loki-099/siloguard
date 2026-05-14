import { useCallback, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { formatChartDateTime, formatChartTime, getHistoryRange } from '../utils/formatters'

const HISTORY_WINDOWS = [
  { label: '1 Hour', minutes: 60 },
  { label: '6 Hours', minutes: 360 },
  { label: '12 Hours', minutes: 720 },
  { label: '24 Hours', minutes: 1440 },
]

const EMPTY_SENSOR = {
  temperature: null,
  humidity: null,
  gas_value: null,
  soil_moisture: null,
  mold_risk_level: 'LOW',
  mold_risk_index: 0,
  fan_status: false,
  buzzer_status: false,
  updated_at: null,
}

export const useSiloGuardData = () => {
  const [currentData, setCurrentData] = useState(EMPTY_SENSOR)
  const [livePoints, setLivePoints] = useState([])
  const [historyWindow, setHistoryWindow] = useState(HISTORY_WINDOWS[0])
  const [historyDomain, setHistoryDomain] = useState(() => getHistoryRange(HISTORY_WINDOWS[0].minutes).domain)
  const [history, setHistory] = useState([])
  const [alerts, setAlerts] = useState([])
  const [actuators, setActuators] = useState({ fan: false, buzzer: false, auto_mode: true })
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState(isSupabaseConfigured ? 'connecting' : 'offline')
  const [toast, setToast] = useState(null)

  const normalizePoint = useCallback((row) => {
    const timestamp = row?.updated_at || row?.created_at || new Date().toISOString()
    return {
      ...row,
      liveTime: formatChartTime(timestamp),
      historyTime: formatChartDateTime(timestamp),
      timestamp,
      timestampMs: new Date(timestamp).getTime(),
    }
  }, [])

  const fetchCurrentData = useCallback(async () => {
    if (!supabase) return

    const { data, error } = await supabase
      .from('current_sensor_data')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw error
    if (data) {
      const row = { ...EMPTY_SENSOR, ...data }
      setCurrentData(row)
      setLivePoints((points) => [...points, normalizePoint(row)].slice(-30))
    }
  }, [normalizePoint])

  const fetchAlerts = useCallback(async () => {
    if (!supabase) return

    const { data, error } = await supabase
      .from('alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(8)

    if (error) throw error
    setAlerts(data || [])
  }, [])

  const fetchActuators = useCallback(async () => {
    if (!supabase) return

    const { data, error } = await supabase.from('actuator_states').select('*').limit(1).maybeSingle()
    if (error) throw error
    if (data) setActuators((state) => ({ ...state, ...data }))
  }, [])

  const fetchHistory = useCallback(
    async (windowOption = historyWindow) => {
      if (!supabase) return

      setHistoryLoading(true)
      const range = getHistoryRange(windowOption.minutes)
      setHistoryDomain(range.domain)
      const { data, error } = await supabase
        .from('sensor_logs')
        .select('*')
        .gte('created_at', range.startIso)
        .lte('created_at', range.endIso)
        .order('created_at', { ascending: true })
        .limit(1000)

      setHistoryLoading(false)
      if (error) throw error
      setHistory((data || []).map(normalizePoint))
    },
    [historyWindow, normalizePoint],
  )

  const updateActuator = useCallback(
    async (key, value) => {
      if (!supabase) return

      const optimistic = { ...actuators, [key]: value }
      setActuators(optimistic)

      const { data: existing } = await supabase.from('actuator_states').select('*').limit(1).maybeSingle()
      const operation = existing
        ? supabase.from('actuator_states').update({ [key]: value }).match(existing)
        : supabase.from('actuator_states').insert({ fan: false, buzzer: false, auto_mode: true, [key]: value })

      const { error } = await operation
      if (error) {
        setActuators(actuators)
        throw error
      }
    },
    [actuators],
  )

  const changeHistoryWindow = useCallback(
    (option) => {
      setHistoryWindow(option)
      fetchHistory(option)
    },
    [fetchHistory],
  )

  useEffect(() => {
    if (!supabase) {
      return
    }

    const loadInitialData = async () => {
      setLoading(true)
      try {
        await Promise.all([fetchCurrentData(), fetchAlerts(), fetchActuators(), fetchHistory()])
        setConnectionStatus('live')
      } catch (error) {
        console.error(error)
        setConnectionStatus('error')
      } finally {
        setLoading(false)
      }
    }

    loadInitialData()
  }, [fetchActuators, fetchAlerts, fetchCurrentData, fetchHistory])

  useEffect(() => {
    if (!supabase) return undefined

    const currentChannel = supabase
      .channel('current-sensor-data-feed')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'current_sensor_data' },
        (payload) => {
          const row = { ...EMPTY_SENSOR, ...(payload.new || {}) }
          setCurrentData(row)
          setLivePoints((points) => [...points, normalizePoint(row)].slice(-30))
          setConnectionStatus('live')
        },
      )
      .subscribe((status) => {
        setConnectionStatus(status === 'SUBSCRIBED' ? 'live' : 'connecting')
      })

    const alertsChannel = supabase
      .channel('alerts-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          setAlerts((items) => [payload.new, ...items].slice(0, 8))
          setToast(payload.new)
        } else {
          fetchAlerts()
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(currentChannel)
      supabase.removeChannel(alertsChannel)
    }
  }, [fetchAlerts, normalizePoint])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(timeout)
  }, [toast])

  return useMemo(
    () => ({
      alerts,
      actuators,
      changeHistoryWindow,
      connectionStatus,
      currentData,
      history,
      historyDomain,
      historyLoading,
      historyWindow,
      historyWindows: HISTORY_WINDOWS,
      isSupabaseConfigured,
      livePoints,
      loading,
      toast,
      updateActuator,
    }),
    [
      alerts,
      actuators,
      changeHistoryWindow,
      connectionStatus,
      currentData,
      history,
      historyDomain,
      historyLoading,
      historyWindow,
      livePoints,
      loading,
      toast,
      updateActuator,
    ],
  )
}
