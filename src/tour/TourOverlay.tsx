import React, { useEffect, useState } from 'react'
import { TOUR_STEPS } from './tourSteps'
import type { TourController } from './useTour'

type ArrowDirection = 'top' | 'bottom' | 'left' | 'right' | null

type SpotlightRect = {
  top: number
  left: number
  width: number
  height: number
}

type TourOverlayProps = {
  tour: TourController
}

export function TourOverlay({ tour }: TourOverlayProps) {
  const { active, currentStep, stepIdx, totalSteps, isFirst, isLast, progress, exiting, next, prev, skip, isMobile, isTablet } = tour

  const TOOLTIP_W = isMobile ? Math.min(window.innerWidth - 32, 320) : isTablet ? 300 : 320
  const SPOT_PAD = isMobile ? 8 : 12

  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null)
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 })
  const [arrowDir, setArrowDir] = useState<ArrowDirection>(null)

  useEffect(() => {
    if (!active) return

    if (currentStep.target !== 'center') {
      const targetEl = document.querySelector(currentStep.target) as HTMLElement | null
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
    }

    const updateLayout = () => {
      const centeredPos = {
        top: window.innerHeight / 2,
        left: window.innerWidth / 2,
      }

      if (currentStep.target === 'center') {
        setSpotlight(null)
        setTooltipPos(centeredPos)
        setArrowDir(null)
        return
      }

      const el = document.querySelector(currentStep.target) as HTMLElement | null
      if (!el) {
        setSpotlight(null)
        setArrowDir(null)
        setTooltipPos(centeredPos)
        return
      }

      const rect = el.getBoundingClientRect()
      const isOffscreen =
        rect.width === 0 ||
        rect.height === 0 ||
        rect.bottom <= 0 ||
        rect.top >= window.innerHeight ||
        rect.right <= 0 ||
        rect.left >= window.innerWidth

      if (isOffscreen) {
        setSpotlight(null)
        setArrowDir(null)
        setTooltipPos(centeredPos)
        return
      }

      const spot: SpotlightRect = {
        top: rect.top - SPOT_PAD,
        left: rect.left - SPOT_PAD,
        width: rect.width + SPOT_PAD * 2,
        height: rect.height + SPOT_PAD * 2,
      }
      setSpotlight(spot)

      if (isMobile) {
        setArrowDir(null)
        return
      }

      const vw = window.innerWidth
      const vh = window.innerHeight
      const tw = TOOLTIP_W
      const th = 300

      let top = 0
      let left = 0

      switch (currentStep.placement) {
        case 'right':
          top = rect.top + rect.height / 2 - th / 2
          left = rect.right + SPOT_PAD + 16
          setArrowDir('left')
          break
        case 'left':
          top = rect.top + rect.height / 2 - th / 2
          left = rect.left - tw - SPOT_PAD - 16
          setArrowDir('right')
          break
        case 'bottom':
          top = rect.bottom + SPOT_PAD + 16
          left = rect.left + rect.width / 2 - tw / 2
          setArrowDir('top')
          break
        case 'top':
          top = rect.top - th - SPOT_PAD - 16
          left = rect.left + rect.width / 2 - tw / 2
          setArrowDir('bottom')
          break
        default:
          top = vh / 2 - th / 2
          left = vw / 2 - tw / 2
          setArrowDir(null)
          break
      }

      top = Math.max(16, Math.min(top, vh - th - 16))
      left = Math.max(12, Math.min(left, vw - tw - 12))

      setTooltipPos({ top, left })
    }

    updateLayout()

    const rafLayout = () => window.requestAnimationFrame(updateLayout)
    const leftPanel = document.querySelector('.left-panel')
    const rightPanel = document.querySelector('.right-panel')
    const delayedA = window.setTimeout(updateLayout, 120)
    const delayedB = window.setTimeout(updateLayout, 320)

    window.addEventListener('resize', rafLayout)
    window.addEventListener('scroll', rafLayout, true)
    window.addEventListener('tour-layout-update', rafLayout)
    leftPanel?.addEventListener('scroll', rafLayout)
    rightPanel?.addEventListener('scroll', rafLayout)

    return () => {
      window.clearTimeout(delayedA)
      window.clearTimeout(delayedB)
      window.removeEventListener('resize', rafLayout)
      window.removeEventListener('scroll', rafLayout, true)
      window.removeEventListener('tour-layout-update', rafLayout)
      leftPanel?.removeEventListener('scroll', rafLayout)
      rightPanel?.removeEventListener('scroll', rafLayout)
    }
  }, [active, currentStep, stepIdx, isMobile, SPOT_PAD, TOOLTIP_W])

  if (!active) return null

  const isCenteredStep = currentStep.target === 'center'
  const useCenteredTooltip = isCenteredStep || (!spotlight && !isCenteredStep)
  const useMobileSheet = isMobile && !useCenteredTooltip

  const tooltipStyle: React.CSSProperties = useMobileSheet
    ? {
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        width: '100%',
        maxHeight: '55vh',
        overflowY: 'auto',
        borderRadius: '20px 20px 0 0',
        padding: '0 0 calc(16px + env(safe-area-inset-bottom, 0px))',
        transform: exiting ? 'translateY(100%)' : 'translateY(0)',
        transition: 'transform 0.28s cubic-bezier(0.32,0.72,0,1), opacity 0.18s ease',
        opacity: exiting ? 0 : 1,
        zIndex: 9001,
        background: 'rgba(15,14,13,0.97)',
        backdropFilter: 'blur(24px) saturate(180%)',
        border: '1px solid rgba(14,165,233,0.2)',
        borderBottom: 'none',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.5)',
        pointerEvents: 'all',
      }
    : {
        position: 'fixed',
        zIndex: 9001,
        width: TOOLTIP_W,
        ...(useCenteredTooltip
          ? {
              top: '50%',
              left: '50%',
              transform: `translate(-50%, -50%) scale(${exiting ? 0.95 : 1})`,
            }
          : {
              top: tooltipPos.top,
              left: tooltipPos.left,
              transform: `scale(${exiting ? 0.95 : 1}) translateY(${exiting ? '6px' : '0'})`,
            }),
        background: 'rgba(15,14,13,0.95)',
        backdropFilter: 'blur(24px) saturate(180%)',
        border: '1px solid rgba(14,165,233,0.25)',
        borderRadius: 16,
        boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
        padding: isMobile ? '16px 0 calc(16px + env(safe-area-inset-bottom, 0px))' : '20px 20px 16px',
        color: '#f1f0ee',
        fontFamily: 'inherit',
        opacity: exiting ? 0 : 1,
        transition: 'opacity 0.18s ease, transform 0.18s cubic-bezier(0.16,1,0.3,1)',
        pointerEvents: 'all',
      }

  return (
    <>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9000,
          pointerEvents: 'none',
        }}
      >
        {spotlight ? (
          <svg
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <mask id="spotlight-mask">
                <rect width="100%" height="100%" fill="white" />
                <rect
                  x={spotlight.left}
                  y={spotlight.top}
                  width={spotlight.width}
                  height={spotlight.height}
                  rx={10}
                  fill="black"
                />
              </mask>
            </defs>
            <rect width="100%" height="100%" fill="rgba(0,0,0,0.72)" mask="url(#spotlight-mask)" />
            <rect
              x={spotlight.left}
              y={spotlight.top}
              width={spotlight.width}
              height={spotlight.height}
              rx={10}
              fill="none"
              stroke={isMobile ? 'rgba(14,165,233,1.0)' : 'rgba(14,165,233,0.8)'}
              strokeWidth={isMobile ? 2.5 : 2}
              style={{
                filter: isMobile
                  ? 'drop-shadow(0 0 14px rgba(14,165,233,0.7))'
                  : 'drop-shadow(0 0 8px rgba(14,165,233,0.6))',
              }}
            />
          </svg>
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(2px)',
            }}
          />
        )}
      </div>

      <div
        style={tooltipStyle}
      >
        {arrowDir && !useCenteredTooltip && !isMobile && (
          <div
            style={{
              position: 'absolute',
              ...(arrowDir === 'left' && { left: -8, top: '50%', transform: 'translateY(-50%)' }),
              ...(arrowDir === 'right' && { right: -8, top: '50%', transform: 'translateY(-50%)' }),
              ...(arrowDir === 'top' && { top: -8, left: '50%', transform: 'translateX(-50%)' }),
              ...(arrowDir === 'bottom' && { bottom: -8, left: '50%', transform: 'translateX(-50%)' }),
              width: 0,
              height: 0,
              borderStyle: 'solid',
              ...(arrowDir === 'left' && {
                borderWidth: '8px 8px 8px 0',
                borderColor: 'transparent rgba(15,14,13,0.95) transparent transparent',
              }),
              ...(arrowDir === 'right' && {
                borderWidth: '8px 0 8px 8px',
                borderColor: 'transparent transparent transparent rgba(15,14,13,0.95)',
              }),
              ...(arrowDir === 'top' && {
                borderWidth: '0 8px 8px 8px',
                borderColor: 'transparent transparent rgba(15,14,13,0.95) transparent',
              }),
              ...(arrowDir === 'bottom' && {
                borderWidth: '8px 8px 0 8px',
                borderColor: 'rgba(15,14,13,0.95) transparent transparent transparent',
              }),
            }}
          />
        )}

        {isMobile && useMobileSheet && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              padding: '12px 0 4px',
              marginBottom: 4,
            }}
          >
            <div
              style={{
                width: 36,
                height: 4,
                borderRadius: 99,
                background: 'rgba(255,255,255,0.2)',
              }}
            />
          </div>
        )}

        <div style={{ padding: isMobile ? '0 16px' : '0' }}>
          <div
            style={{
              height: isMobile ? 3 : 2,
              borderRadius: 99,
              background: 'rgba(148,163,184,0.15)',
              marginBottom: isMobile ? 16 : 14,
              overflow: 'hidden',
            }}
          >
          <div
            style={{
              height: '100%',
              borderRadius: 99,
              background: 'linear-gradient(90deg, #0ea5e9, #38bdf8)',
              width: `${progress}%`,
              transition: 'width 0.4s cubic-bezier(0.16,1,0.3,1)',
            }}
          />
          </div>

          <div
            style={{
              fontSize: isMobile ? 10 : 9,
              fontWeight: 600,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: '#0ea5e9',
              marginBottom: 8,
            }}
          >
            {currentStep.category === 'welcome' && currentStep.id !== 'done'
              ? 'Overview'
              : currentStep.id === 'done'
                ? "You're all set"
                : `Step ${stepIdx} of ${totalSteps - 2}`}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div
              style={{
                width: isMobile ? 40 : 36,
                height: isMobile ? 40 : 36,
                borderRadius: 10,
                background: 'rgba(14,165,233,0.12)',
                border: '1px solid rgba(14,165,233,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: isMobile ? 20 : 18,
                flexShrink: 0,
              }}
            >
              {currentStep.icon}
            </div>
            <h3
              style={{
                fontSize: isMobile ? 16 : 15,
                fontWeight: 700,
                color: '#f1f0ee',
                lineHeight: 1.3,
                margin: 0,
              }}
            >
              {currentStep.title}
            </h3>
          </div>

          <p
            style={{
              fontSize: isMobile ? 13 : 12.5,
              lineHeight: isMobile ? 1.7 : 1.65,
              color: 'rgba(241,240,238,0.75)',
              margin: '0 0 12px',
            }}
          >
            {currentStep.description}
          </p>

          {(currentStep.increases || currentStep.decreases) && (
            <div
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 10,
                padding: isMobile ? '10px 12px' : '9px 11px',
                marginBottom: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
              }}
            >
              {currentStep.increases && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 13, lineHeight: 1, marginTop: 1 }}>📈</span>
                  <span style={{ fontSize: isMobile ? 12 : 11, lineHeight: 1.5, color: 'rgba(134,239,172,0.9)' }}>
                    {currentStep.increases}
                  </span>
                </div>
              )}
              {currentStep.decreases && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 13, lineHeight: 1, marginTop: 1 }}>📉</span>
                  <span style={{ fontSize: isMobile ? 12 : 11, lineHeight: 1.5, color: 'rgba(252,165,165,0.9)' }}>
                    {currentStep.decreases}
                  </span>
                </div>
              )}
            </div>
          )}

          {isMobile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <button
                onClick={next}
                style={{
                  width: '100%',
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#fff',
                  background: 'linear-gradient(135deg,#0ea5e9,#0284c7)',
                  border: 'none',
                  borderRadius: 12,
                  padding: '13px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 12px rgba(14,165,233,0.35)',
                  minHeight: 44,
                }}
              >
                {isLast ? '✅ Got it!' : 'Next →'}
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                {!isFirst && (
                  <button
                    onClick={prev}
                    style={{
                      flex: 1,
                      fontSize: 13,
                      fontWeight: 600,
                      minHeight: 44,
                      color: 'rgba(241,240,238,0.7)',
                      background: 'rgba(255,255,255,0.07)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 12,
                      cursor: 'pointer',
                    }}
                  >
                    ← Back
                  </button>
                )}
                <button
                  onClick={skip}
                  style={{
                    flex: 1,
                    fontSize: 13,
                    minHeight: 44,
                    color: 'rgba(148,163,184,0.6)',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 12,
                    cursor: 'pointer',
                  }}
                >
                  Skip tour
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                onClick={skip}
                style={{
                  fontSize: 11,
                  color: 'rgba(148,163,184,0.7)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '6px 0',
                  marginRight: 'auto',
                }}
              >
                Skip tour
              </button>

              {!isFirst && (
                <button
                  onClick={prev}
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'rgba(241,240,238,0.6)',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 8,
                    padding: '7px 14px',
                    cursor: 'pointer',
                  }}
                >
                  ← Back
                </button>
              )}

              <button
                onClick={next}
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#fff',
                  background: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
                  border: 'none',
                  borderRadius: 8,
                  padding: '7px 18px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 12px rgba(14,165,233,0.4)',
                }}
              >
                {isLast ? '🎯 Start Simulating' : 'Next →'}
              </button>
            </div>
          )}

          {isMobile && stepIdx < 2 && (
            <div
              style={{
                textAlign: 'center',
                fontSize: 10,
                color: 'rgba(148,163,184,0.4)',
                marginTop: 8,
                marginBottom: -4,
                letterSpacing: '0.04em',
              }}
            >
              ← swipe to navigate →
            </div>
          )}
        </div>
      </div>

      {!isMobile && !useCenteredTooltip && (
        <div
          style={{
            position: 'fixed',
            bottom: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9002,
            fontSize: 10,
            color: 'rgba(148,163,184,0.45)',
            letterSpacing: '0.05em',
            pointerEvents: 'none',
          }}
        >
          → Next · ← Back · Esc Skip
        </div>
      )}
    </>
  )
}
