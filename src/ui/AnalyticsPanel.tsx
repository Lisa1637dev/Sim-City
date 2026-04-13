import React, { useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  ComposedChart,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from 'recharts'
import type { SimSnapshot } from '../engine/InsightEngine'

type AnalyticsPanelProps = {
  open: boolean
  onClose: () => void
}

const panelFont = "'IBM Plex Sans', 'Segoe UI', Tahoma, sans-serif"

const tooltipStyle: CSSProperties = {
  background: 'rgba(7, 16, 34, 0.96)',
  border: '1px solid rgba(56,189,248,0.26)',
  borderRadius: 10,
  fontSize: 11,
  color: '#e2e8f0',
}

const sectionTitleStyle: CSSProperties = {
  fontSize: 10,
  letterSpacing: 1.8,
  color: '#94a3b8',
  marginBottom: 10,
}

function shortZoneName(id: string): string {
  return id.replace('zone_', '').slice(0, 7)
}

function signedValue(value: number, suffix: string): string {
  const rounded = Math.round(value)
  if (rounded > 0) return `+${rounded}${suffix}`
  if (rounded < 0) return `${rounded}${suffix}`
  return `0${suffix}`
}

function readHistoryFromWindow(): SimSnapshot[] {
  const cp = (window as any).__cityPulse
  return Array.isArray(cp?.history) ? cp.history : []
}

export const AnalyticsPanel = React.memo(function AnalyticsPanel({ open, onClose }: AnalyticsPanelProps) {
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth)
  const [history, setHistory] = useState<SimSnapshot[]>([])
  const [forecast, setForecast] = useState<any[]>([])
  const [anomalies, setAnomalies] = useState<any[]>([])
  const [correlations, setCorrelations] = useState<any[]>([])

  const isMobile = viewportWidth < 900
  const isSmallMobile = viewportWidth < 500
  const panelWidth = isMobile ? '100vw' : viewportWidth < 1280 ? 'min(520px, 96vw)' : 'min(560px, 94vw)'

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const refresh = () => {
      if (!open) return

      const cp = (window as any).__cityPulse
      setHistory(readHistoryFromWindow())
      setForecast(Array.isArray(cp?.forecast) ? cp.forecast : [])
      setAnomalies(Array.isArray(cp?.anomalies) ? cp.anomalies : [])
      setCorrelations(Array.isArray(cp?.correlations) ? cp.correlations : [])
    }

    refresh()
    const id = window.setInterval(refresh, 5000)
    return () => window.clearInterval(id)
  }, [open])

  const historyWindow = useMemo(() => history.slice(-40), [history])

  const latestSnapshot = history.length > 0 ? history[history.length - 1] : null

  const congestionData = useMemo(
    () =>
      history.slice(-40).map((h) => ({
        tick: h.tick,
        congestion: +(h.avgCongestion * 100).toFixed(1),
      })),
    [history]
  )

  const combinedData = useMemo(
    () => [
      ...congestionData.slice(-20).map((d) => ({ ...d, forecast: null, upper: null, lower: null })),
      ...forecast.map((d) => ({
        tick: d.tick,
        congestion: null,
        forecast: d.predicted,
        upper: d.upper,
        lower: d.lower,
      })),
    ],
    [congestionData, forecast]
  )

  const zoneData = useMemo(() => {
    const latest = history.length > 0 ? history[history.length - 1] : null
    if (!latest) return []
    return Object.values(latest.zones).map((z) => ({
      name: shortZoneName(z.id),
      demand: z.demand,
      supply: z.supply,
    }))
  }, [history])

  const waitData = useMemo(
    () =>
      history.slice(-40).map((h) => ({
        tick: h.tick,
        wait: Math.round(h.avgWaitTime),
      })),
    [history]
  )

  const fleetData = useMemo(
    () =>
      history.slice(-40).map((h) => ({
        tick: h.tick,
        util: Math.round((h.vehicleCount / 100) * 100),
      })),
    [history]
  )

  const zoneTotals = useMemo(() => {
    if (!latestSnapshot) return { demand: 0, supply: 0 }
    return Object.values(latestSnapshot.zones).reduce(
      (acc, z) => {
        acc.demand += z.demand
        acc.supply += z.supply
        return acc
      },
      { demand: 0, supply: 0 }
    )
  }, [latestSnapshot])

  const latestCongestion = latestSnapshot ? latestSnapshot.avgCongestion * 100 : 0
  const latestWait = latestSnapshot ? latestSnapshot.avgWaitTime : 0
  const coverage =
    zoneTotals.demand > 0 ? Math.max(0, Math.min(180, (zoneTotals.supply / zoneTotals.demand) * 100)) : 100

  const congestionDelta =
    congestionData.length > 5
      ? congestionData[congestionData.length - 1].congestion - congestionData[congestionData.length - 6].congestion
      : 0
  const waitDelta =
    waitData.length > 5 ? waitData[waitData.length - 1].wait - waitData[waitData.length - 6].wait : 0

  const congestionTrendColor = congestionDelta > 0 ? '#f87171' : '#94a3b8'
  const waitTrendColor = waitDelta > 0 ? '#fbbf24' : '#94a3b8'

  const peakCongestion = history.length > 0 ? Math.max(...history.map((h) => h.avgCongestion)) * 100 : 0
  const avgWait =
    history.reduce((sum, h) => sum + h.avgWaitTime, 0) / Math.max(1, history.length)
  const minWait = history.length > 0 ? Math.min(...history.map((h) => h.avgWaitTime)) : 0
  const totalTicks = history.length

  return (
    <div
      style={{
        position: 'fixed',
        right: 0,
        top: 0,
        display: open ? 'block' : 'none',
        width: panelWidth,
        height: '100dvh',
        background: 'linear-gradient(185deg, rgba(8,16,34,0.94) 0%, rgba(4,10,24,0.97) 60%, rgba(3,7,19,0.98) 100%)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderLeft: '1px solid rgba(56,189,248,0.24)',
        boxShadow: '-28px 0 80px rgba(0,0,0,0.56)',
        transition: 'transform 0.4s cubic-bezier(0.16,1,0.3,1)',
        transform: open ? 'translateX(0)' : 'translateX(100%)',
        zIndex: 200,
        overflow: 'hidden',
        pointerEvents: open ? 'auto' : 'none',
        fontFamily: panelFont,
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 260,
          height: 260,
          right: -90,
          top: -80,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56,189,248,0.25) 0%, rgba(56,189,248,0) 70%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          height: '100%',
          overflowY: 'auto',
          padding: isMobile
            ? '14px 12px calc(14px + env(safe-area-inset-bottom, 0px) + 58px)'
            : '22px 22px calc(22px + env(safe-area-inset-bottom, 0px) + 56px)',
          boxSizing: 'border-box',
          scrollPaddingBottom: isMobile ? 90 : 72,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: isMobile ? 12 : 16 }}>
          <div>
            <div style={{ fontSize: 10, letterSpacing: 2.6, color: '#38bdf8', marginBottom: 4 }}>CITY PULSE</div>
            <div style={{ fontSize: isMobile ? 18 : 20, fontWeight: 700, color: '#f8fafc' }}>Analytics Report</div>
            <div style={{ fontSize: 11, color: 'rgba(226,232,240,0.52)' }}>Live updates every 5s</div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#e2e8f0',
              borderRadius: 9,
              padding: isMobile ? '8px 10px' : '8px 14px',
              cursor: 'pointer',
              fontSize: 11,
              letterSpacing: 1,
              fontWeight: 600,
            }}
          >
            CLOSE
          </button>
        </div>

        <div
          style={{
            marginBottom: 14,
            padding: '11px 12px',
            borderRadius: 10,
            background: 'rgba(8, 18, 38, 0.62)',
            border: '1px solid rgba(148,163,184,0.2)',
            color: '#94a3b8',
            fontSize: 10,
            letterSpacing: 1.1,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: isMobile ? 'wrap' : 'nowrap',
          }}
        >
          <span>DATA WINDOW</span>
          <span style={{ color: '#e2e8f0', fontWeight: 600 }}>{historyWindow.length} snapshots</span>
        </div>

        {history.length < 5 ? (
          <div
            style={{
              marginTop: 12,
              padding: '18px 16px',
              borderRadius: 12,
              border: '1px solid rgba(148,163,184,0.2)',
              background: 'rgba(7, 16, 34, 0.5)',
              color: '#94a3b8',
            }}
          >
            <div style={{ color: '#e2e8f0', fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Stabilizing metrics feed</div>
            <div style={{ fontSize: 12, lineHeight: 1.55, marginBottom: 14 }}>
              Simulation history is still warming up. Charts unlock after 5 snapshots.
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {[42, 65, 54].map((width, idx) => (
                <div
                  key={idx}
                  style={{
                    height: 7,
                    borderRadius: 999,
                    width: `${width}%`,
                    background: 'linear-gradient(90deg, rgba(56,189,248,0.35), rgba(56,189,248,0.06))',
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                gap: 10,
                marginBottom: 14,
              }}
            >
              {[
                {
                  label: 'Congestion Now',
                  value: `${latestCongestion.toFixed(1)}%`,
                  detail: `${signedValue(congestionDelta, '%')} in 5 samples`,
                  tone: '#f87171',
                  detailColor: congestionTrendColor,
                },
                {
                  label: 'Avg Wait Now',
                  value: `${Math.round(latestWait)}s`,
                  detail: `${signedValue(waitDelta, 's')} in 5 samples`,
                  tone: '#e2e8f0',
                  detailColor: waitTrendColor,
                },
                {
                  label: 'Demand Coverage',
                  value: `${coverage.toFixed(0)}%`,
                  detail: `${Math.round(zoneTotals.supply)} supply / ${Math.round(zoneTotals.demand)} demand`,
                  tone: '#e2e8f0',
                  detailColor: '#94a3b8',
                },
                {
                  label: 'Fleet Active',
                  value: `${fleetData[fleetData.length - 1]?.util ?? 0}%`,
                  detail: `${history.length} total records`,
                  tone: '#e2e8f0',
                  detailColor: '#94a3b8',
                },
              ].map((tile) => (
                <div
                  key={tile.label}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 11,
                    border: '1px solid rgba(148,163,184,0.18)',
                    background: 'rgba(7,16,34,0.58)',
                  }}
                >
                  <div style={{ fontSize: 9, letterSpacing: 1.2, color: '#94a3b8', marginBottom: 5 }}>{tile.label}</div>
                  <div
                    style={{
                      fontSize: isMobile ? 22 : 24,
                      lineHeight: 1,
                      fontWeight: 700,
                      color: tile.tone,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {tile.value}
                  </div>
                  <div style={{ marginTop: 6, fontSize: 10, color: tile.detailColor }}>{tile.detail}</div>
                </div>
              ))}
            </div>

            <div
              style={{
                marginBottom: 14,
                borderRadius: 11,
                border: '1px solid rgba(148,163,184,0.16)',
                background: 'rgba(7, 16, 34, 0.5)',
                padding: isMobile ? 10 : 12,
              }}
            >
              <div style={sectionTitleStyle}>NETWORK CONGESTION TREND</div>
              <ResponsiveContainer width="100%" height={isMobile ? 118 : 126}>
                <AreaChart data={congestionData}>
                  <defs>
                    <linearGradient id="congGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f87171" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="tick" hide />
                  <YAxis domain={[0, 100]} hide />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [Number(v).toFixed(1) + '%', 'Congestion']} />
                  <Area
                    type="monotone"
                    dataKey="congestion"
                    stroke="#f87171"
                    strokeWidth={2}
                    fill="url(#congGrad)"
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div
              style={{
                marginBottom: 14,
                borderRadius: 11,
                border: '1px solid rgba(148,163,184,0.16)',
                background: 'rgba(7, 16, 34, 0.5)',
                padding: isMobile ? 10 : 12,
              }}
            >
              <div style={sectionTitleStyle}>ZONE DEMAND VS SUPPLY</div>
              <ResponsiveContainer width="100%" height={isMobile ? 156 : 170}>
                <BarChart data={zoneData} barSize={10} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#94a3b8' }} />
                  <YAxis hide domain={[0, 12]} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="demand" fill="rgba(56,189,248,0.7)" radius={[2, 2, 0, 0]} name="Demand" isAnimationActive={false} />
                  <Bar dataKey="supply" fill="rgba(226,232,240,0.4)" radius={[2, 2, 0, 0]} name="Supply" isAnimationActive={false} />
                  <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div
              style={{
                marginBottom: 14,
                borderRadius: 11,
                border: '1px solid rgba(148,163,184,0.16)',
                background: 'rgba(7, 16, 34, 0.5)',
                padding: isMobile ? 10 : 12,
              }}
            >
              <div style={sectionTitleStyle}>PASSENGER WAIT TIME</div>
              <ResponsiveContainer width="100%" height={isMobile ? 102 : 108}>
                <LineChart data={waitData}>
                  <XAxis dataKey="tick" hide />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v: any) => [Math.round(Number(v)) + 's', 'Average Wait']}
                  />
                  <Line type="monotone" dataKey="wait" stroke="#e2e8f0" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div
              style={{
                marginBottom: 14,
                borderRadius: 11,
                border: '1px solid rgba(148,163,184,0.16)',
                background: 'rgba(7, 16, 34, 0.5)',
                padding: isMobile ? 10 : 12,
              }}
            >
              <div style={sectionTitleStyle}>FLEET UTILIZATION</div>
              <ResponsiveContainer width="100%" height={isMobile ? 90 : 92}>
                <AreaChart data={fleetData}>
                  <defs>
                    <linearGradient id="fleetGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="tick" hide />
                  <YAxis hide domain={[0, 100]} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v: any) => [Math.round(Number(v)) + '%', 'Fleet Active']}
                  />
                  <Area
                    type="monotone"
                    dataKey="util"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    fill="url(#fleetGrad)"
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div style={{ marginBottom: isMobile ? 24 : 32 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontSize: 10, letterSpacing: 2, color: '#64748b' }}>DEMAND FORECAST</div>
                {!isSmallMobile && <div style={{ fontSize: 9, color: '#475569' }}>Next 20 ticks · 90% CI</div>}
              </div>
              <ResponsiveContainer width="100%" height={isMobile ? 136 : 150}>
                <ComposedChart data={combinedData}>
                  <XAxis dataKey="tick" hide />
                  <YAxis domain={[0, 100]} hide />
                  <Tooltip
                    contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 11 }}
                    formatter={(v: any, name: any) => [
                      v != null ? Number(v).toFixed(1) + '%' : '—',
                      name === 'forecast' ? 'Forecast' : name === 'congestion' ? 'Actual' : name,
                    ]}
                  />
                  <Area dataKey="upper" stroke="none" fill="#0ea5e9" fillOpacity={0.1} legendType="none" isAnimationActive={false} />
                  <Area dataKey="lower" stroke="none" fill="#ffffff" fillOpacity={1} legendType="none" isAnimationActive={false} />
                  <Line dataKey="congestion" stroke="#0f172a" strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false} />
                  <Line dataKey="forecast" stroke="#0ea5e9" strokeWidth={2} strokeDasharray="4 3" dot={false} connectNulls={false} isAnimationActive={false} />
                  <ReferenceLine
                    x={congestionData[congestionData.length - 1]?.tick}
                    stroke="#e2e8f0"
                    strokeDasharray="2 2"
                    label={{ value: 'NOW', position: 'top', fontSize: 8, fill: '#94a3b8' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', gap: 16, marginTop: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 16, height: 2, background: '#0f172a' }} />
                  <span style={{ fontSize: 9, color: '#94a3b8' }}>Actual</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 16, height: 2, background: '#0ea5e9', borderTop: '2px dashed #0ea5e9' }} />
                  <span style={{ fontSize: 9, color: '#94a3b8' }}>Forecast</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 16, height: 8, background: 'rgba(14,165,233,0.1)', borderRadius: 2 }} />
                  <span style={{ fontSize: 9, color: '#94a3b8' }}>90% CI</span>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: isMobile ? 24 : 32 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontSize: 10, letterSpacing: 2, color: '#64748b' }}>ANOMALY DETECTION</div>
                <div
                  style={{
                    fontSize: 9,
                    background: anomalies.length > 0 ? '#fef2f2' : '#f0fdf4',
                    color: anomalies.length > 0 ? '#ef4444' : '#22c55e',
                    padding: '2px 8px',
                    borderRadius: 4,
                    fontWeight: 700,
                  }}
                >
                  {anomalies.length > 0 ? anomalies.length + ' DETECTED' : 'NOMINAL'}
                </div>
              </div>

              {anomalies.length === 0 && (
                <div style={{ fontSize: 11, color: '#94a3b8', padding: '12px 0' }}>
                  No anomalies detected in current window
                </div>
              )}

              {anomalies.map((a, i) => (
                <div
                  key={i}
                  style={{
                    marginBottom: 8,
                    padding: '10px 12px',
                    background: a.severity > 0.7 ? '#fef2f2' : a.severity > 0.4 ? '#fffbeb' : '#f8fafc',
                    border: `1px solid ${a.severity > 0.7 ? '#fecaca' : a.severity > 0.4 ? '#fde68a' : '#e2e8f0'}`,
                    borderRadius: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: isMobile ? 'column' : 'row',
                      justifyContent: 'space-between',
                      alignItems: isMobile ? 'stretch' : 'flex-start',
                      gap: isMobile ? 8 : 0,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>
                        {String(a.type).replace(/_/g, ' ').toUpperCase()}
                      </div>
                      <div style={{ fontSize: 10, color: '#64748b' }}>{a.description}</div>
                    </div>
                    <div style={{ textAlign: isMobile ? 'left' : 'right', minWidth: 60 }}>
                      <div style={{ fontSize: 9, color: '#94a3b8' }}>severity</div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: a.severity > 0.7 ? '#ef4444' : a.severity > 0.4 ? '#f59e0b' : '#64748b',
                        }}
                      >
                        {Math.round(a.severity * 100)}%
                      </div>
                    </div>
                  </div>
                  <div style={{ height: 2, background: '#f1f5f9', borderRadius: 1, marginTop: 8 }}>
                    <div
                      style={{
                        height: '100%',
                        borderRadius: 1,
                        width: Math.round(a.severity * 100) + '%',
                        background: a.severity > 0.7 ? '#ef4444' : a.severity > 0.4 ? '#f59e0b' : '#0ea5e9',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginBottom: isMobile ? 24 : 32 }}>
              <div style={{ fontSize: 10, letterSpacing: 2, color: '#64748b', marginBottom: 16 }}>
                VARIABLE CORRELATIONS
              </div>

              {correlations.map((c, i) => (
                <div
                  key={i}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? '1fr' : '150px 1fr 40px',
                    alignItems: 'center',
                    marginBottom: 10,
                    gap: isMobile ? 6 : 0,
                  }}
                >
                  <div style={{ fontSize: 10, color: '#475569' }}>{c.label}</div>
                  <div style={{ margin: isMobile ? '0' : '0 12px', position: 'relative', height: 4 }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: 0,
                        width: 1,
                        height: '100%',
                        background: '#e2e8f0',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: c.r >= 0 ? '50%' : 50 + c.r * 50 + '%',
                        width: Math.abs(c.r * 50) + '%',
                        height: '100%',
                        borderRadius: 2,
                        background: c.r > 0.5 ? '#0ea5e9' : c.r < -0.5 ? '#f97316' : '#94a3b8',
                        transition: 'all 0.5s ease',
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      minWidth: isMobile ? 0 : 40,
                      textAlign: isMobile ? 'left' : 'right',
                      color: Math.abs(c.r) > 0.5 ? '#0f172a' : '#94a3b8',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {c.r >= 0 ? '+' : ''}
                    {c.r.toFixed(2)}
                  </div>
                </div>
              ))}

              <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 8 }}>
                Pearson r · +1 = perfect positive · -1 = perfect negative
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                gap: 10,
                marginTop: 2,
                marginBottom: 4,
              }}
            >
              {[
                { label: 'Peak Congestion', value: peakCongestion.toFixed(1) + '%', color: '#f87171' },
                { label: 'Avg Wait', value: Math.round(avgWait) + 's', color: '#e2e8f0' },
                { label: 'Best Wait', value: Math.round(minWait) + 's', color: '#e2e8f0' },
                { label: 'Ticks Recorded', value: totalTicks, color: '#e2e8f0' },
              ].map((s) => (
                <div
                  key={s.label}
                  style={{
                    padding: '10px 12px',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.07)',
                  }}
                >
                  <div style={{ fontSize: 9, letterSpacing: 1.2, color: '#94a3b8', marginBottom: 5 }}>{s.label}</div>
                  <div
                    style={{
                      fontSize: 21,
                      fontWeight: 700,
                      color: s.color,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {s.value}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
})
