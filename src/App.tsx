import { useState, useRef, useEffect } from 'react'
import { recordSnapshot, generateInsights, getPeakHour } from './engine/InsightEngine'
import type { SimSnapshot } from './engine/InsightEngine'
import { forecastDemand, detectAnomalies, computeCorrelations } from './engine/ForecastEngine'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CameraControls, type CameraControls as CameraControlsImpl } from '@react-three/drei'
import { LandingPage } from './landing/LandingPage'
import { RoadNetwork } from './scene/RoadNetwork'
import { DynamicLighting } from './scene/DynamicLighting'
import { ZoneMesh } from './scene/ZoneMesh'
import { VehicleInstances } from './scene/VehicleInstances'
import { Trees } from './scene/Trees'
import { StreetLights } from './scene/StreetLights'
import { ROAD_GRAPH } from './config/cityGrid'
import { useSimStore, getSimState } from './store/simStore'
import { runTick } from './engine/SimulationEngine'
import { AnalyticsPanel } from './ui/AnalyticsPanel'
import { HUD } from './ui/HUD'
import { TourOverlay } from './tour/TourOverlay'
import { useTour } from './tour/useTour'

const SIM_TICK_MS = 800

// Tick loop lives INSIDE Canvas so it has access to useFrame
function SimLoop() {
  const lastTickRef = useRef(0)

  useFrame(({ clock }) => {
    const now = clock.getElapsedTime() * 1000
    if (now - lastTickRef.current >= SIM_TICK_MS) {
      lastTickRef.current = now
      const { sim, ui } = getSimState()
      const nextSim = runTick(sim, ui)
      useSimStore.getState().updateSim(nextSim)
    }
  })
  return null
}

type CameraIntroProps = { active: boolean }

function CameraIntro({ active }: CameraIntroProps) {
  const controlsRef = useRef<CameraControlsImpl>(null)
  const hasAnimated = useRef(false)

  useEffect(() => {
    if (!active || hasAnimated.current) return
    if (!controlsRef.current) return
    hasAnimated.current = true

    // Start position — high cinematic overview
    controlsRef.current.setPosition(0, 2500, 800, false)
    controlsRef.current.setTarget(0, 0, 0, false)

    // Animate to gameplay position over 2.5 seconds
    const timer = window.setTimeout(() => {
      if (controlsRef.current) {
        controlsRef.current.setPosition(200, 850, 650, true)
        controlsRef.current.setTarget(0, 0, 0, true)
      }
    }, 100)

    return () => window.clearTimeout(timer)
  }, [active])

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      dollyToCursor={false}
      maxPolarAngle={Math.PI / 2.5}
      minDistance={300}
      maxDistance={1800}
      smoothTime={2.5}
      draggingSmoothTime={0.1}
    />
  )
}

function SceneFog({ timeOfDay }: { timeOfDay: number }) {
  const { scene } = useThree()

  useEffect(() => {
    // Fog color matches sky — dense at night, light during day
    const isNight = timeOfDay < 6 || timeOfDay > 20
    const isDawn = timeOfDay >= 6 && timeOfDay < 8
    const isGolden = timeOfDay >= 17 && timeOfDay <= 19

    const fogColor = isNight
      ? '#060d1e'
      : isDawn
        ? '#ff7043'
        : isGolden
          ? '#ffb347'
          : '#c8ddf0'

    const fogNear = isNight ? 600 : 800
    const fogFar = isNight ? 1600 : 2400

    scene.fog = new THREE.Fog(fogColor, fogNear, fogFar)
  }, [timeOfDay, scene])

  return null
}

function SimulationScene() {
  const timeOfDay = useSimStore((s) => s.ui.timeOfDay)
  const zones = useSimStore((s) => s.sim.zones)
  const vehicles = useSimStore((s) => s.sim.vehicles)

  return (
    <>
      <DynamicLighting timeOfDay={timeOfDay} />
      <pointLight position={[0, 200, 0]} intensity={0.8} color="#1a3a5c" distance={1200} />
      <pointLight position={[-300, 100, -200]} intensity={0.4} color="#0f2a40" distance={800} />
      <pointLight position={[300, 100, 200]} intensity={0.4} color="#0f2a40" distance={800} />
      <SceneFog timeOfDay={timeOfDay} />
      <SimLoop />
      <RoadNetwork graph={ROAD_GRAPH} />
      <Trees />
      <ZoneMesh zones={zones} />
      <StreetLights timeOfDay={timeOfDay} />
      <VehicleInstances vehicles={vehicles} timeOfDay={timeOfDay} maxVehicles={100} />
    </>
  )
}

function InsightTracker() {
  const tick = useSimStore(s => s.sim.tick)
  const historyRef = useRef<SimSnapshot[]>([])

  useEffect(() => {
    if (tick % 5 !== 0) return

    const { sim, ui } = getSimState()

    const snapshot: SimSnapshot = {
      tick: sim.tick,
      timeOfDay: ui.timeOfDay,
      zones: Object.fromEntries(
        Object.entries(sim.zones).map(([id, z]) => [id, {
          id: z.id,
          type: z.type,
          demand: z.demand,
          supply: z.supply,
          congestion: z.congestion
        }])
      ),
      avgCongestion: sim.kpis.avgCongestion,
      avgWaitTime: sim.kpis.avgWaitTime,
      vehicleCount: sim.kpis.activeVehicles
    }

    historyRef.current = recordSnapshot(historyRef.current, snapshot)

    const current = (window as any).__cityPulse ?? {}
    ;(window as any).__cityPulse = {
      insights: current.insights || [],
      peakHour: current.peakHour || '--:--',
      history: historyRef.current,
      forecast: current.forecast || [],
      anomalies: current.anomalies || [],
      correlations: current.correlations || [],
    }

    if (tick % 10 === 0 && historyRef.current.length >= 5) {
      ;(window as any).__cityPulse = {
        insights: generateInsights(historyRef.current),
        peakHour: getPeakHour(historyRef.current),
        history: historyRef.current,
        forecast: forecastDemand(historyRef.current, 20),
        anomalies: detectAnomalies(historyRef.current),
        correlations: computeCorrelations(historyRef.current),
      }
    }
  }, [tick])

  return null
}

export default function App() {
  const [view, setView] = useState<'landing' | 'simulation'>('landing')
  const [simOpacity, setSimOpacity] = useState(0)
  const [showHUD, setShowHUD] = useState(false)
  const [analyticsOpen, setAnalyticsOpen] = useState(false)
  const tour = useTour()

  useEffect(() => {
    if (!tour.active || view !== 'simulation' || !showHUD) return

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault()
        tour.next()
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        tour.prev()
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        tour.skip()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [tour.active, tour.next, tour.prev, tour.skip, view, showHUD])

  const handleEnter = () => {
    setView('simulation')
    setShowHUD(false)
    setAnalyticsOpen(false)
    window.setTimeout(() => setSimOpacity(1), 50)
    window.setTimeout(() => setShowHUD(true), 2800)
  }

  if (view === 'landing') {
    return <LandingPage onEnter={handleEnter} />
  }

  return (
    <div
      style={{
        opacity: simOpacity,
        transition: 'opacity 1.2s ease',
        width: '100vw',
        height: '100dvh',
        background: 'transparent',
        position: 'relative',
      }}
    >
      <Canvas
        camera={{ position: [0, 2500, 800], fov: 42, near: 1, far: 5000 }}
        style={{ background: 'transparent' }}
        shadows
      >
        <SimulationScene />
        <CameraIntro active={view === 'simulation'} />
      </Canvas>
      <div
        onClick={() => setAnalyticsOpen(false)}
        style={{
          position: 'fixed',
          inset: 0,
          background: analyticsOpen
            ? 'radial-gradient(circle at 20% 10%, rgba(56,189,248,0.14), rgba(3,8,20,0.72) 65%)'
            : 'transparent',
          opacity: analyticsOpen ? 1 : 0,
          transition: 'opacity 0.3s ease',
          pointerEvents: analyticsOpen ? 'auto' : 'none',
          zIndex: 150,
        }}
      />
      <InsightTracker />
      <AnalyticsPanel open={analyticsOpen} onClose={() => setAnalyticsOpen(false)} />
      <button
        type="button"
        onClick={tour.restart}
        style={{
          position: 'fixed',
          top: showHUD ? 56 : 10,
          right: 14,
          width: 28,
          height: 28,
          borderRadius: '50%',
          background: 'rgba(14,165,233,0.1)',
          border: '1px solid rgba(14,165,233,0.25)',
          color: '#0ea5e9',
          fontSize: 13,
          fontWeight: 700,
          cursor: 'pointer',
          zIndex: 170,
          pointerEvents: 'auto',
          display: 'grid',
          placeItems: 'center',
        }}
        aria-label="Restart guided tour"
        title="Restart guided tour"
      >
        ?
      </button>
      {showHUD && (
        <div style={{ opacity: showHUD ? 1 : 0, transition: 'opacity 0.8s ease' }}>
          <HUD
            onAnalytics={() => setAnalyticsOpen(true)}
            tourActive={tour.active}
            tourTarget={tour.active ? tour.currentStep.target : null}
          />
        </div>
      )}
      {view === 'simulation' && showHUD && <TourOverlay tour={tour} />}
    </div>
  )
}
