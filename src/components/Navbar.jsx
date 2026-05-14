import { Activity, DatabaseZap } from 'lucide-react'

const statusMap = {
  live: 'Live',
  connecting: 'Connecting',
  error: 'Error',
  offline: 'Not configured',
}

export const Navbar = ({ connectionStatus, now }) => {
  const isLive = connectionStatus === 'live'

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3">
          {/* <div className="grid size-11 place-items-center rounded-2xl border border-cyan-300/30 bg-cyan-300/10 shadow-lg shadow-cyan-500/10">
            <DatabaseZap className="size-6 text-cyan-200" />
          </div> */}
          <img src="/logo.png" alt="SiloGuard" className="size-11" />
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">Realtime IoT</p>
            <h1 className="text-xl font-semibold text-white sm:text-2xl">
              SiloGuard - Smart Rice Storage Monitoring
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-200">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">
            <span className={`size-2.5 rounded-full ${isLive ? 'animate-pulse bg-emerald-300' : 'bg-amber-300'}`} />
            <Activity className="size-4 text-cyan-200" />
            <span>{statusMap[connectionStatus] || connectionStatus}</span>
          </div>
          <time className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-slate-300">
            {now}
          </time>
        </div>
      </div>
    </header>
  )
}
