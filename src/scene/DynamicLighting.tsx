import * as THREE from 'three'
import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'

const TIME_KEYS = [
  { h: 0, amb: '#1a2040', ambI: 1.2, sun: '#2a2a5e', sunI: 0.8, bg: '#080d1a' },
  { h: 5, amb: '#2a2050', ambI: 1.0, sun: '#3d2a6e', sunI: 0.6, bg: '#0d0d2b' },
  { h: 6, amb: '#ff7043', ambI: 1.2, sun: '#ff8c42', sunI: 2.0, bg: '#ff6b35' },
  { h: 8, amb: '#fff3e0', ambI: 2.0, sun: '#ffffff', sunI: 3.5, bg: '#d6e4f0' },
  { h: 12, amb: '#ffffff', ambI: 2.5, sun: '#ffffff', sunI: 4.5, bg: '#c8ddf0' },
  { h: 17, amb: '#ffcc80', ambI: 1.8, sun: '#ff9800', sunI: 3.0, bg: '#ffb347' },
  { h: 19, amb: '#ff5722', ambI: 1.0, sun: '#e64a19', sunI: 1.5, bg: '#c0392b' },
  { h: 20, amb: '#1a237e', ambI: 1.4, sun: '#283593', sunI: 0.8, bg: '#1a1a3e' },
  { h: 22, amb: '#0d1333', ambI: 1.2, sun: '#1a1a3e', sunI: 0.6, bg: '#080d1a' },
  { h: 24, amb: '#1a2040', ambI: 1.2, sun: '#2a2a5e', sunI: 0.8, bg: '#080d1a' },
]

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function lerpColor(c1: string, c2: string, t: number): string {
  const a = new THREE.Color(c1)
  const b = new THREE.Color(c2)
  return a.lerp(b, t).getStyle()
}

function getTimeValues(hour: number) {
  // Find surrounding keyframes
  let lo = TIME_KEYS[0]
  let hi = TIME_KEYS[TIME_KEYS.length - 1]
  for (let i = 0; i < TIME_KEYS.length - 1; i++) {
    if (hour >= TIME_KEYS[i].h && hour <= TIME_KEYS[i + 1].h) {
      lo = TIME_KEYS[i]
      hi = TIME_KEYS[i + 1]
      break
    }
  }

  const t = (hour - lo.h) / Math.max(0.001, hi.h - lo.h)
  return {
    ambientColor: lerpColor(lo.amb, hi.amb, t),
    ambientIntensity: lerp(lo.ambI, hi.ambI, t),
    sunColor: lerpColor(lo.sun, hi.sun, t),
    sunIntensity: lerp(lo.sunI, hi.sunI, t),
    bgColor: lerpColor(lo.bg, hi.bg, t),
    // Sun position: arc across the sky
    sunX: Math.cos((hour / 24) * Math.PI * 2 - Math.PI / 2) * 800,
    sunY: Math.max(50, Math.sin((hour / 24) * Math.PI * 2) * 700),
    sunZ: 300,
  }
}

export function DynamicLighting({ timeOfDay }: { timeOfDay: number }) {
  const ambientRef = useRef<THREE.AmbientLight>(null)
  const sunRef = useRef<THREE.DirectionalLight>(null)
  const fillRef = useRef<THREE.DirectionalLight>(null)
  const { scene } = useThree()

  useEffect(() => {
    const v = getTimeValues(timeOfDay)

    if (ambientRef.current) {
      ambientRef.current.color.set(v.ambientColor)
      ambientRef.current.intensity = v.ambientIntensity
    }
    if (sunRef.current) {
      sunRef.current.color.set(v.sunColor)
      sunRef.current.intensity = v.sunIntensity
      sunRef.current.position.set(v.sunX, v.sunY, v.sunZ)
    }
    if (fillRef.current) {
      // Fill light always slightly blue/cool, dimmer version of ambient
      fillRef.current.color.set('#c8d8ff')
      fillRef.current.intensity = v.ambientIntensity * 0.3
    }

    // Update scene background color
    scene.background = new THREE.Color(v.bgColor)
  }, [timeOfDay, scene])

  return (
    <>
      <ambientLight ref={ambientRef} />
      <directionalLight ref={sunRef} castShadow={false} />
      <directionalLight ref={fillRef} position={[-400, 300, -200]} />
    </>
  )
}
