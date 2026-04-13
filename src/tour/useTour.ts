import { useCallback, useEffect, useRef, useState } from 'react'
import { TOUR_STEPS, hasDoneTour, markTourDone } from './tourSteps'

export function useTour() {
  const [active, setActive] = useState(!hasDoneTour())
  const [stepIdx, setStepIdx] = useState(0)
  const [exiting, setExiting] = useState(false)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)
  const [isTablet, setIsTablet] = useState(window.innerWidth >= 768 && window.innerWidth < 1024)

  const touchStartX = useRef<number>(0)
  const touchStartY = useRef<number>(0)

  useEffect(() => {
    const check = () => {
      setIsMobile(window.innerWidth < 768)
      setIsTablet(window.innerWidth >= 768 && window.innerWidth < 1024)
    }

    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const currentStep = TOUR_STEPS[stepIdx]
  const totalSteps = TOUR_STEPS.length
  const isFirst = stepIdx === 0
  const isLast = stepIdx === totalSteps - 1
  const progress = ((stepIdx + 1) / totalSteps) * 100

  const skip = useCallback(() => {
    setExiting(true)
    window.setTimeout(() => {
      setActive(false)
      markTourDone()
    }, 300)
  }, [])

  const next = useCallback(() => {
    if (isLast) {
      skip()
      return
    }
    setExiting(true)
    window.setTimeout(() => {
      setStepIdx((i) => i + 1)
      setExiting(false)
    }, 180)
  }, [isLast, skip])

  const prev = useCallback(() => {
    if (isFirst) return
    setExiting(true)
    window.setTimeout(() => {
      setStepIdx((i) => i - 1)
      setExiting(false)
    }, 180)
  }, [isFirst])

  const restart = useCallback(() => {
    setStepIdx(0)
    setExiting(false)
    setActive(true)
  }, [])

  const onTouchStart = useCallback((e: TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
  }, [])

  const onTouchEnd = useCallback((e: TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touchStartX.current
    const dy = Math.abs(e.changedTouches[0].clientY - touchStartY.current)

    if (dy > 60) return
    if (dx < -50) next()
    if (dx > 50) prev()
  }, [next, prev])

  useEffect(() => {
    if (!active) return

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })

    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [active, onTouchStart, onTouchEnd])

  return {
    active,
    currentStep,
    stepIdx,
    totalSteps,
    isFirst,
    isLast,
    progress,
    exiting,
    next,
    prev,
    skip,
    restart,
    isMobile,
    isTablet,
  }
}

export type TourController = ReturnType<typeof useTour>
