import React, { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useSimStore } from '../store/simStore'

const palette = {
  accent: '#0ea5e9',
  success: '#22c55e',
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  textFaint: '#64748b',
  warning: '#f59e0b',
  critical: '#ef4444',
  surface: 'rgba(255,255,255,0.95)',
  panelBg: 'rgba(255,255,255,0.92)',
  surfaceBorder: 'rgba(0,0,0,0.08)',
}

const zoneColors: Record<'residential' | 'office' | 'commercial', string> = {
  residential: '#0ea5e9',
  office: '#22c55e',
  commercial: '#f97316',
}

const baseFont = "'Segoe UI', Tahoma, sans-serif"

const panelStyle: CSSProperties = {
  background: palette.panelBg,
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
  border: `1px solid ${palette.surfaceBorder}`,
  borderRadius: 12,
  boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
  color: palette.textPrimary,
  fontFamily: baseFont,
}

const controlBlockStyle: CSSProperties = { marginBottom: 12 }

const sectionLabelStyle: CSSProperties = {
  fontSize: 9,
  letterSpacing: 2,
  color: '#94a3b8',
  textTransform: 'uppercase',
  marginBottom: 12,
  fontWeight: 600,
}

const kpiLabelStyle: CSSProperties = {
  fontSize: 9,
  letterSpacing: 2,
  color: '#94a3b8',
  textTransform: 'uppercase',
  marginBottom: 2,
}

const inputStyle: CSSProperties = {
  width: '100%',
  height: 3,
  accentColor: palette.accent,
  marginBottom: 14,
  pointerEvents: 'auto',
}

function formatSimTime(tick: number): string {
  const totalMinutes = 8 * 60 + tick * 0.8
  const roundedMinutes = Math.floor(totalMinutes)
  const hours = Math.floor(roundedMinutes / 60) % 24
  const minutes = roundedMinutes % 60
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
}

function formatTimeOfDay(timeOfDay: number): string {
  const hours = Math.floor(timeOfDay) % 24
  const minutes = Math.round((timeOfDay - Math.floor(timeOfDay)) * 60)
  const normalizedHours = minutes === 60 ? (hours + 1) % 24 : hours
  const normalizedMinutes = minutes === 60 ? 0 : minutes
  return `${normalizedHours.toString().padStart(2, '0')}:${normalizedMinutes.toString().padStart(2, '0')}`
}

function getSurgeColor(multiplier: number): string {
  if (multiplier >= 2.5) return palette.warning
  return palette.accent
}

function getFulfillmentColor(rate: number): string {
  if (rate < 30) return palette.critical
  return palette.textPrimary
}

function getCongestionColor(congestion: number): string {
  if (congestion > 0.6) return palette.critical
  return palette.textPrimary
}

function getInsightDotColor(severity: string): string {
  if (severity === 'critical') return palette.critical
  if (severity === 'warning') return palette.warning
  return palette.accent
}

function zoneInitial(type: 'residential' | 'office' | 'commercial'): 'R' | 'O' | 'C' {
  if (type === 'residential') return 'R'
  if (type === 'office') return 'O'
  return 'C'
}

function shortZoneId(id: string): string {
  const stripped = id.replace(/^zone_/, '')
  if (stripped.length <= 8) return stripped
  return stripped.slice(0, 8)
}

type HUDProps = {
  onAnalytics: () => void
  tourActive?: boolean
  tourTarget?: string | null
}

type InsightItem = {
  id: string
  text: string
  detail: string
  severity: 'info' | 'warning' | 'critical'
}

export const HUD = React.memo(function HUD({ onAnalytics, tourActive = false, tourTarget = null }: HUDProps) {
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth)
  const tick = useSimStore((s) => s.sim.tick)
  const vehicleCount = useSimStore((s) => Object.keys(s.sim.vehicles).length)
  const kpis = useSimStore((s) => s.sim.kpis)
  const zones = useSimStore((s) => s.sim.zones)
  const timeOfDay = useSimStore((s) => s.ui.timeOfDay)
  const fleetSize = useSimStore((s) => s.ui.vehicleCount)
  const surge = useSimStore((s) => s.ui.surgeMultiplier)
  const weather = useSimStore((s) => s.ui.isRaining)
  const setDemandWeights = useSimStore((s) => s.setDemandWeights)
  const demandWeights = useSimStore((s) => s.ui.demandWeights)
  const movingCount = useSimStore((s) => Object.values(s.sim.vehicles).filter((v) => v.state === 'moving').length)
  const servingCount = useSimStore((s) => Object.values(s.sim.vehicles).filter((v) => v.state === 'serving').length)
  const idleCount = useSimStore((s) => Object.values(s.sim.vehicles).filter((v) => v.state === 'idle').length)
  const setUI = useSimStore((s) => s.setUI)

  const simTime = formatSimTime(tick)
  const timeOfDayLabel = formatTimeOfDay(timeOfDay)
  const surgeColor = getSurgeColor(surge)
  const fulfillmentColor = getFulfillmentColor(kpis.fulfillmentRate)
  const congestionColor = getCongestionColor(kpis.avgCongestion)

  const activeVehicles = vehicleCount

  const zoneDemandRows = useMemo(
    () =>
      Object.values(zones).map((z) => ({
        id: z.id,
        name: z.id.replace('zone_', '').substring(0, 8),
        demand: z.demand,
        type: z.type,
      })),
    [zones]
  )

  const bottomStats = useMemo(
    () => ({
      moving: movingCount,
      serving: servingCount,
      idle: idleCount,
    }),
    [movingCount, servingCount, idleCount]
  )

  const [insights, setInsights] = useState<InsightItem[]>([])
  const [peakHour, setPeakHour] = useState('--:--')
  const [leftOpen, setLeftOpen] = useState(() => window.innerWidth >= 768)
  const [rightOpen, setRightOpen] = useState(() => window.innerWidth >= 1024)
  const lastInsightSignature = useRef('')

  const isMobile = viewportWidth < 768
  const isCompactWindow = viewportWidth < 1280
  const headerHeight = isMobile ? 44 : 48
  const bottomBarHeight = isMobile ? 46 : 40
  const leftPanelWidth = isMobile ? Math.max(300, viewportWidth - 16) : isCompactWindow ? 220 : 248
  const rightPanelWidth = isMobile ? Math.max(300, viewportWidth - 16) : isCompactWindow ? 236 : 272

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (!isMobile || !tourActive || !tourTarget) return

    const leftTargets = new Set([
      '#slider-timeofday',
      '#slider-fleetsize',
      '#slider-surge',
      '#select-weather',
      '#demand-weights',
    ])

    const rightTargets = new Set([
      '#kpi-waittime',
      '#kpi-revenue',
      '#kpi-congestion',
    ])

    if (leftTargets.has(tourTarget)) {
      setLeftOpen(true)
      setRightOpen(false)
    } else if (rightTargets.has(tourTarget)) {
      setRightOpen(true)
      setLeftOpen(false)
    } else if (tourTarget === '#bottom-bar' || tourTarget === '#btn-analytics' || tourTarget === 'center') {
      setLeftOpen(false)
      setRightOpen(false)
    }

    const notifyNow = window.setTimeout(() => window.dispatchEvent(new Event('tour-layout-update')), 40)
    const notifyAfterTransition = window.setTimeout(() => window.dispatchEvent(new Event('tour-layout-update')), 260)

    return () => {
      window.clearTimeout(notifyNow)
      window.clearTimeout(notifyAfterTransition)
    }
  }, [isMobile, tourActive, tourTarget])

  const toggleLeftPanel = () => {
    setLeftOpen((prev) => {
      const next = !prev
      if (isMobile && next) setRightOpen(false)
      return next
    })
  }

  const toggleRightPanel = () => {
    setRightOpen((prev) => {
      const next = !prev
      if (isMobile && next) setLeftOpen(false)
      return next
    })
  }

  useEffect(() => {
    const syncInsights = () => {
      const cp = (window as any).__cityPulse
      if (cp) {
        const nextInsights = Array.isArray(cp.insights) ? cp.insights : []
        const nextPeakHour = typeof cp.peakHour === 'string' ? cp.peakHour : '--:--'
        const signature = `${nextPeakHour}|${nextInsights.length}|${nextInsights[0]?.id ?? ''}|${nextInsights[0]?.severity ?? ''}`

        if (signature !== lastInsightSignature.current) {
          lastInsightSignature.current = signature
          setInsights(nextInsights)
          setPeakHour(nextPeakHour)
        }
      }
    }

    syncInsights()
    const id = window.setInterval(syncInsights, 2500)
    return () => window.clearInterval(id)
  }, [])

  const fulfillmentDisplay = kpis.fulfillmentRate.toFixed(1)
  const avgWaitSeconds = kpis.avgWaitTime > 9000 ? null : Math.round(kpis.avgWaitTime)
  const avgWaitColor = avgWaitSeconds !== null && avgWaitSeconds > 300 ? palette.warning : palette.textPrimary
  const congestionPercent = Math.max(0, Math.min(100, kpis.avgCongestion * 100))
  const congestionBarColor = congestionPercent < 40
    ? palette.success
    : congestionPercent <= 70
      ? palette.warning
      : palette.critical

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100dvh',
        pointerEvents: 'none',
        zIndex: 100,
        fontFamily: baseFont,
      }}
    >
      <style>
        {`
          .left-panel::-webkit-scrollbar { width: 3px; }
          .left-panel::-webkit-scrollbar-track { background: transparent; }
          .left-panel::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 2px; }
          .right-panel::-webkit-scrollbar { width: 3px; }
          .right-panel::-webkit-scrollbar-track { background: transparent; }
          .right-panel::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 2px; }
          input[type=range]::-webkit-slider-thumb {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #0ea5e9;
            cursor: pointer;
            border: 2px solid #fff;
            box-shadow: 0 1px 4px rgba(0,0,0,0.15);
            -webkit-appearance: none;
          }
          input[type=range]::-webkit-slider-runnable-track {
            height: 3px;
            border-radius: 2px;
            background: #e2e8f0;
          }
        `}
      </style>

      <div
        style={{
          height: headerHeight,
          background: palette.surface,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          borderBottom: '1px solid rgba(0,0,0,0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: isMobile ? '0 12px' : '0 24px',
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          boxShadow: '0 1px 12px rgba(0,0,0,0.06)',
          pointerEvents: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: palette.accent, display: 'inline-block' }} />
          {!isMobile && <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: 3, color: palette.textPrimary }}>CITY PULSE</span>}
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 9, letterSpacing: 2, color: '#94a3b8', textTransform: 'uppercase' }}>SIM TIME</div>
          <div style={{ fontSize: isMobile ? 14 : 16, fontWeight: 700, color: palette.textPrimary, fontVariantNumeric: 'tabular-nums' }}>{simTime}</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 16 }}>
          {!isMobile && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: palette.success, display: 'inline-block' }} />
              <span style={{ fontSize: 10, letterSpacing: 2, color: palette.success, fontWeight: 600 }}>LIVE</span>
            </div>
          )}
          {!isMobile && <span style={{ fontSize: 10, color: '#94a3b8', fontVariantNumeric: 'tabular-nums' }}>TICK {tick}</span>}
          <button
            id="btn-analytics"
            onClick={onAnalytics}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#0284c7'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#0ea5e9'
            }}
            style={{
              background: palette.accent,
              color: '#ffffff',
              border: 'none',
              borderRadius: 6,
              padding: isMobile ? '6px 10px' : '6px 14px',
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: 2,
              cursor: 'pointer',
              textTransform: 'uppercase',
              pointerEvents: 'auto',
            }}
          >
            Analytics
          </button>
        </div>
      </div>

      <div
        style={{
          ...panelStyle,
          position: 'fixed',
          left: isMobile ? 8 : 16,
          right: isMobile ? 8 : 'auto',
          top: isMobile ? 'auto' : 64,
          bottom: isMobile ? bottomBarHeight + 8 : 'auto',
          height: isMobile ? 'min(62dvh, 560px)' : 'calc(100dvh - 112px)',
          width: leftOpen ? leftPanelWidth : 40,
          paddingBottom: 0,
          overflow: 'visible',
          transition: 'width 0.22s cubic-bezier(0.16,1,0.3,1)',
          pointerEvents: 'auto',
          display: isMobile && !leftOpen ? 'none' : 'block',
          zIndex: isMobile ? 260 : 100,
        }}
      >
        <button
          onClick={toggleLeftPanel}
          style={{
            position: 'absolute',
            right: isMobile ? 12 : -12,
            top: isMobile ? 10 : 16,
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: '#fff',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            cursor: 'pointer',
            fontSize: 14,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
            color: '#475569',
            pointerEvents: 'auto',
          }}
        >
          {isMobile ? '✕' : leftOpen ? '‹' : '›'}
        </button>

        <div
          className="left-panel"
          style={{
            height: '100%',
            padding: isMobile ? 14 : 16,
            paddingBottom: 20,
            overflowY: 'auto',
            overflowX: 'hidden',
            scrollPaddingBottom: 20,
            opacity: leftOpen ? 1 : 0,
            pointerEvents: leftOpen ? 'auto' : 'none',
          }}
        >
          <div style={sectionLabelStyle}>Simulation Controls</div>

          <div style={controlBlockStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: '#334155', fontWeight: 500 }}>TIME OF DAY</span>
              <span style={{ fontSize: 11, color: palette.accent, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{timeOfDayLabel}</span>
            </div>
            <input
              id="slider-timeofday"
              type="range"
              min={0}
              max={24}
              step={0.5}
              value={timeOfDay}
              onChange={(e) => {
                const value = Number(e.target.value)
                setUI({ timeOfDay: value })
              }}
              style={inputStyle}
            />
          </div>

          <div style={controlBlockStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: '#334155', fontWeight: 500 }}>FLEET SIZE</span>
              <span style={{ fontSize: 11, color: palette.accent, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fleetSize}</span>
            </div>
            <input
              id="slider-fleetsize"
              type="range"
              min={5}
              max={80}
              step={5}
              value={fleetSize}
              onChange={(e) => {
                const value = Number(e.target.value)
                setUI({ vehicleCount: value })
              }}
              style={inputStyle}
            />
          </div>

          <div style={controlBlockStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: '#334155', fontWeight: 500 }}>SURGE</span>
              <span style={{ fontSize: 11, color: surgeColor, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{surge}x</span>
            </div>
            <input
              id="slider-surge"
              type="range"
              min={1}
              max={4}
              step={0.5}
              value={surge}
              onChange={(e) => {
                const value = Number(e.target.value)
                setUI({ surgeMultiplier: value })
              }}
              style={inputStyle}
            />
          </div>

          <div id="select-weather" style={controlBlockStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: '#334155', fontWeight: 500 }}>WEATHER</span>
              <span
                style={{
                  fontSize: 11,
                  color: weather ? palette.warning : palette.accent,
                  fontWeight: 700,
                  letterSpacing: 1,
                }}
              >
                {weather ? 'RAIN' : 'CLEAR'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setUI({ isRaining: false })
                }}
                style={{
                  width: '100%',
                  background: weather ? '#f8fafc' : '#e0f2fe',
                  border: weather ? '1px solid #e2e8f0' : '1px solid rgba(14,165,233,0.4)',
                  borderRadius: 8,
                  padding: '9px 0',
                  fontSize: 11,
                  color: weather ? '#64748b' : '#0369a1',
                  fontWeight: 700,
                  cursor: 'pointer',
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                  pointerEvents: 'auto',
                }}
              >
                Clear
              </button>

              <button
                type="button"
                onClick={() => {
                  setUI({ isRaining: true })
                }}
                style={{
                  width: '100%',
                  background: weather ? '#e0f2fe' : '#f8fafc',
                  border: weather ? '1px solid rgba(14,165,233,0.4)' : '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '9px 0',
                  fontSize: 11,
                  color: weather ? '#0369a1' : '#64748b',
                  fontWeight: 700,
                  cursor: 'pointer',
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                  pointerEvents: 'auto',
                }}
              >
                Rain
              </button>
            </div>
          </div>

          <div style={{ height: 1, background: '#f1f5f9', margin: '14px 0' }} />

          <div id="demand-weights" style={{ marginBottom: 14 }}>
            <div style={{ ...sectionLabelStyle, marginBottom: 12 }}>Demand Allocation</div>

            {[
              { key: 'residential', label: 'Residential', color: '#0ea5e9' },
              { key: 'office', label: 'Office', color: '#22c55e' },
              { key: 'commercial', label: 'Commercial', color: '#f97316' },
            ].map(({ key, label, color }) => (
              <div key={key} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 11, color: '#334155', fontWeight: 500 }}>{label}</span>
                  <span style={{ fontSize: 11, color, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {demandWeights[key as keyof typeof demandWeights]}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={80}
                  value={demandWeights[key as keyof typeof demandWeights]}
                  style={{ width: '100%', accentColor: color, height: 3 }}
                  onChange={(e) => {
                    const sliderKey = key as keyof typeof demandWeights
                    const newVal = Number(e.target.value)
                    const oldVal = demandWeights[sliderKey]
                    const delta = newVal - oldVal

                    const others = ['residential', 'office', 'commercial'].filter((k) => k !== key)
                    const otherTotal = others.reduce(
                      (sum, k) => sum + demandWeights[k as keyof typeof demandWeights],
                      0
                    )

                    const newWeights = { ...demandWeights, [sliderKey]: newVal }
                    others.forEach((k) => {
                      const typedKey = k as keyof typeof demandWeights
                      const share = otherTotal > 0 ? demandWeights[typedKey] / otherTotal : 0.5
                      newWeights[typedKey] = Math.max(10, Math.round(demandWeights[typedKey] - delta * share))
                    })

                    const sum = Object.values(newWeights).reduce((s, v) => s + v, 0)
                    const diff = 100 - sum
                    const firstOther = others[0] as keyof typeof demandWeights
                    newWeights[firstOther] += diff

                    setDemandWeights(newWeights)
                  }}
                />
                <div
                  style={{
                    height: 2,
                    borderRadius: 1,
                    background: '#f1f5f9',
                    marginTop: 3,
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      borderRadius: 1,
                      width: `${demandWeights[key as keyof typeof demandWeights]}%`,
                      background: color,
                    }}
                  />
                </div>
              </div>
            ))}

            <div
              style={{
                fontSize: 9,
                color: '#94a3b8',
                textAlign: 'right',
                letterSpacing: 1,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              TOTAL: {Object.values(demandWeights).reduce((s, v) => s + v, 0)}%
            </div>
          </div>

          <div style={{ height: 1, background: '#f1f5f9', margin: '14px 0' }} />

          <div style={sectionLabelStyle}>Zones</div>
          <div>
            {[
              { label: 'Residential', color: zoneColors.residential },
              { label: 'Office', color: zoneColors.office },
              { label: 'Commercial', color: zoneColors.commercial },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: item.color, display: 'inline-block' }} />
                <span style={{ fontSize: 11, color: '#475569' }}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          ...panelStyle,
          position: 'fixed',
          right: isMobile ? 8 : 16,
          left: isMobile ? 8 : 'auto',
          top: isMobile ? 'auto' : 64,
          bottom: isMobile ? bottomBarHeight + 8 : 'auto',
          height: isMobile ? 'min(62dvh, 560px)' : 'calc(100dvh - 112px)',
          width: rightOpen ? rightPanelWidth : 40,
          paddingBottom: 0,
          overflow: 'visible',
          transition: 'width 0.22s cubic-bezier(0.16,1,0.3,1)',
          pointerEvents: 'auto',
          display: isMobile && !rightOpen ? 'none' : 'block',
          zIndex: isMobile ? 260 : 100,
        }}
      >
        <button
          onClick={toggleRightPanel}
          style={{
            position: 'absolute',
            left: isMobile ? 'auto' : -12,
            right: isMobile ? 12 : 'auto',
            top: isMobile ? 10 : 16,
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: '#fff',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            cursor: 'pointer',
            fontSize: 14,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
            color: '#475569',
            pointerEvents: 'auto',
          }}
        >
          {isMobile ? '✕' : rightOpen ? '›' : '‹'}
        </button>

        <div
          className="right-panel"
          style={{
            height: '100%',
            padding: isMobile ? 14 : 16,
            paddingBottom: 64,
            overflowY: 'auto',
            overflowX: 'hidden',
            scrollPaddingBottom: 64,
            opacity: rightOpen ? 1 : 0,
            pointerEvents: rightOpen ? 'auto' : 'none',
          }}
        >
          <div style={sectionLabelStyle}>Live Analytics</div>

          <div style={{ marginBottom: 14 }}>
            <div style={kpiLabelStyle}>Active Vehicles</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: palette.accent, fontVariantNumeric: 'tabular-nums' }}>{activeVehicles}</div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <div style={kpiLabelStyle}>Fulfillment</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: fulfillmentColor, fontVariantNumeric: 'tabular-nums' }}>{fulfillmentDisplay}%</div>
          </div>

          <div id="kpi-waittime" style={{ marginBottom: 14 }}>
            <div style={kpiLabelStyle}>Avg Wait</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: avgWaitColor, fontVariantNumeric: 'tabular-nums' }}>
              {avgWaitSeconds === null ? '-' : `${avgWaitSeconds}s`}
            </div>
          </div>

          <div id="kpi-revenue" style={{ marginBottom: 14 }}>
            <div style={kpiLabelStyle}>Avg Price</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: palette.textPrimary, fontVariantNumeric: 'tabular-nums' }}>
              Rs {Math.round(kpis.avgPrice)}
            </div>
          </div>

          <div id="kpi-congestion" style={{ marginBottom: 14 }}>
            <div style={kpiLabelStyle}>Congestion</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: congestionColor, fontVariantNumeric: 'tabular-nums' }}>{congestionPercent.toFixed(0)}%</div>
            <div style={{ height: 3, borderRadius: 2, background: '#f1f5f9', marginTop: 6, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${congestionPercent}%`,
                  height: '100%',
                  background: congestionBarColor,
                }}
              />
            </div>
          </div>

          <div style={{ height: 1, background: '#f1f5f9', margin: '14px 0' }} />

          <div style={sectionLabelStyle}>Zone Demand (Top 10)</div>
          <div>
            {zoneDemandRows.slice(0, 10).map((zone) => {
              const demandPercent = Math.max(0, Math.min(100, (zone.demand / 12) * 100))
              const demandColor = zone.type === 'residential'
                ? zoneColors.residential
                : zone.type === 'office'
                  ? zoneColors.office
                  : zoneColors.commercial
              return (
                <div key={zone.id} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 10, color: '#64748b' }}>{zoneInitial(zone.type)} · {zone.name}</span>
                    <span style={{ fontSize: 10, color: palette.textPrimary, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{Math.round(zone.demand)}</span>
                  </div>
                  <div style={{ height: 2, background: '#f1f5f9', marginTop: 4, overflow: 'hidden' }}>
                    <div style={{ width: `${demandPercent}%`, height: '100%', background: demandColor }} />
                  </div>
                </div>
              )
            })}
          </div>

          <div style={{ height: 1, background: '#f1f5f9', margin: '14px 0' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={sectionLabelStyle}>Peak Hour</span>
            <span style={{ fontSize: 18, fontWeight: 700, color: palette.warning, fontVariantNumeric: 'tabular-nums' }}>{peakHour}</span>
          </div>

          <div style={sectionLabelStyle}>Insights</div>
          <div
            style={{
              maxHeight: isMobile ? '24vh' : '34vh',
              overflowY: 'auto',
              overflowX: 'hidden',
              paddingRight: 4,
              paddingBottom: 8,
            }}
          >
            {insights.length === 0 && (
              <div style={{ fontSize: 11, color: '#64748b', fontStyle: 'italic', lineHeight: 1.5 }}>
                Collecting data...
              </div>
            )}

            {insights.map((ins) => (
              <div
                key={ins.id}
                style={{
                  marginBottom: 10,
                  padding: '10px 12px',
                  background: '#f8fafc',
                  transition: 'background 0.3s ease',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  overflow: 'visible',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      background: getInsightDotColor(ins.severity),
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#0f172a',
                      lineHeight: 1.4,
                      whiteSpace: 'normal',
                      overflowWrap: 'break-word',
                      wordBreak: 'normal',
                    }}
                  >
                    {ins.text}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: '#334155',
                    marginTop: 4,
                    lineHeight: 1.6,
                    whiteSpace: 'normal',
                    overflowWrap: 'break-word',
                    wordBreak: 'normal',
                  }}
                >
                  {ins.detail}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {isMobile && !leftOpen && (
        <button
          onClick={toggleLeftPanel}
          style={{
            position: 'fixed',
            left: 12,
            bottom: bottomBarHeight + 14,
            width: 46,
            height: 46,
            borderRadius: '50%',
            border: '1px solid rgba(0,0,0,0.08)',
            background: '#ffffff',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            fontSize: 18,
            cursor: 'pointer',
            zIndex: 270,
            pointerEvents: 'auto',
          }}
        >
          ⚙
        </button>
      )}

      {isMobile && !rightOpen && (
        <button
          onClick={toggleRightPanel}
          style={{
            position: 'fixed',
            right: 12,
            bottom: bottomBarHeight + 14,
            width: 46,
            height: 46,
            borderRadius: '50%',
            border: '1px solid rgba(0,0,0,0.08)',
            background: '#ffffff',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            fontSize: 18,
            cursor: 'pointer',
            zIndex: 270,
            pointerEvents: 'auto',
          }}
        >
          📊
        </button>
      )}

      <div
        id="bottom-bar"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: bottomBarHeight,
          background: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          borderTop: '1px solid rgba(0,0,0,0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isMobile ? 20 : 40,
          boxShadow: '0 -1px 12px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 9, letterSpacing: 2, color: '#94a3b8', textTransform: 'uppercase' }}>Moving</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: zoneColors.residential, fontVariantNumeric: 'tabular-nums' }}>{bottomStats.moving}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 9, letterSpacing: 2, color: '#94a3b8', textTransform: 'uppercase' }}>Serving</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: zoneColors.office, fontVariantNumeric: 'tabular-nums' }}>{bottomStats.serving}</span>
        </div>

        {!isMobile && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 9, letterSpacing: 2, color: '#94a3b8', textTransform: 'uppercase' }}>Idle</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', fontVariantNumeric: 'tabular-nums' }}>{bottomStats.idle}</span>
          </div>
        )}
      </div>
    </div>
  )
})
