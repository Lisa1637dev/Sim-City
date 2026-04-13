import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { HashLoader } from 'react-spinners'
import carVideo from '../assets/city_pulse_seekable.mp4'

const FRAME_COUNT = 120

type ScrollTextProps = {
  progress: number
  showAt: number
  hideAt: number
  subtitle: string
  title: string
  body: string
  align: 'left' | 'right'
  top?: string
  sideOffset?: string
}

type FinalCTAProps = {
  progress: number
  showAt: number
  onEnter: () => void
}

type ScrollHintProps = {
  progress: number
  mountStyle?: CSSProperties
}

type CountUpProps = {
  to: number
  suffix?: string
  duration?: number
  delay?: number
}

const ScrollText = ({
  progress,
  showAt,
  hideAt,
  subtitle,
  title,
  body,
  align,
  top = '50%',
  sideOffset = '8%',
}: ScrollTextProps) => {
  let opacity = 0
  let translateY = 20
  const fadeInEnd = showAt + 0.06
  const fadeOutStart = hideAt - 0.06

  if (progress >= showAt && progress <= hideAt) {
    if (progress < fadeInEnd) {
      opacity = (progress - showAt) / 0.06
      translateY = 20 * (1 - opacity)
    } else if (progress > fadeOutStart) {
      opacity = 1 - (progress - fadeOutStart) / 0.06
      translateY = 0
    } else {
      opacity = 1
      translateY = 0
    }
  }

  return (
    <div
      className="hero-text"
      style={{
        position: 'absolute',
        top,
        width: 'min(520px, calc(100vw - 24px))',
        opacity: Math.max(0, Math.min(1, opacity)),
        transform: `translateY(calc(-50% + ${translateY}px))`,
        transition:
          'opacity 0.24s cubic-bezier(0.25, 0.46, 0.45, 0.94), transform 0.24s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
        willChange: 'transform, opacity',
        pointerEvents: 'none',
        zIndex: 2,
        ...(align === 'left' ? { left: sideOffset } : { right: sideOffset }),
      }}
    >
      <div
        className="hero-badge hero-tag"
        style={{
          fontSize: '11px',
          letterSpacing: '4px',
          color: '#38bdf8',
          fontWeight: 700,
          textTransform: 'uppercase',
          marginBottom: '12px',
        }}
      >
        {subtitle}
      </div>
      <h2
        className="hero-headline"
        style={{
          fontSize: 'clamp(32px, 5vw, 64px)',
          fontWeight: 800,
          color: '#ffffff',
          lineHeight: 1.1,
          margin: '0 0 16px 0',
        }}
      >
        {title}
      </h2>
      <p
        className="hero-subtitle"
        style={{
          fontSize: '16px',
          color: 'rgba(255,255,255,0.65)',
          lineHeight: 1.7,
          margin: 0,
        }}
      >
        {body}
      </p>
    </div>
  )
}

const FinalCTA = ({ progress, showAt, onEnter }: FinalCTAProps) => {
  const btnRef = useRef<HTMLButtonElement>(null)

  const onEnterButton = () => {
    if (!btnRef.current) return
    btnRef.current.style.transform = 'translateY(-2px) scale(1.02)'
    btnRef.current.style.boxShadow = '0 8px 32px rgba(14,165,233,0.45)'
  }

  const onLeaveButton = () => {
    if (!btnRef.current) return
    btnRef.current.style.transform = 'translateY(0) scale(1)'
    btnRef.current.style.boxShadow = '0 2px 12px rgba(14,165,233,0.3)'
  }

  const onDownButton = () => {
    if (!btnRef.current) return
    btnRef.current.style.transform = 'translateY(0) scale(0.97)'
  }

  const visible = progress > showAt
  const opacity = visible ? Math.min(1, (progress - showAt) / 0.08) : 0
  const translateY = visible ? 24 * (1 - opacity) : 24

  return (
    <div
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: `translate(-50%, calc(-50% + ${translateY}px))`,
        textAlign: 'center',
        opacity,
        pointerEvents: opacity > 0.8 ? 'auto' : 'none',
        transition: 'opacity 120ms linear, transform 120ms linear',
        zIndex: 2,
      }}
    >
      <div
        style={{
          fontSize: '13px',
          letterSpacing: '4px',
          color: '#38bdf8',
          fontWeight: 700,
          marginBottom: '16px',
        }}
      >
        CITY PULSE
      </div>
      <h1
        style={{
          fontSize: 'clamp(40px, 6vw, 80px)',
          fontWeight: 800,
          color: '#ffffff',
          lineHeight: 1.05,
          margin: 0,
        }}
      >
        Take control of the city.
      </h1>
      <p
        style={{
          fontSize: '16px',
          color: 'rgba(255,255,255,0.35)',
          marginTop: '8px',
          marginBottom: '40px',
        }}
      >
        A 3D urban mobility simulation
      </p>
      <button
        ref={btnRef}
        className="hero-cta cta-primary"
        data-animated=""
        type="button"
        onClick={onEnter}
        onMouseEnter={onEnterButton}
        onMouseLeave={onLeaveButton}
        onMouseDown={onDownButton}
        onMouseUp={onEnterButton}
        style={{
          padding: '18px 48px',
          background: 'linear-gradient(135deg, rgba(14,165,233,0.9), rgba(2,132,199,0.85))',
          color: '#ffffff',
          fontSize: '13px',
          fontWeight: 800,
          letterSpacing: '3px',
          borderRadius: '4px',
          border: '1px solid rgba(56,189,248,0.45)',
          cursor: 'pointer',
          boxShadow: '0 2px 12px rgba(14,165,233,0.3)',
          transition: 'transform 0.2s cubic-bezier(0.16,1,0.3,1), box-shadow 0.2s cubic-bezier(0.16,1,0.3,1)',
          willChange: 'transform',
        }}
      >
        ENTER SIMULATION →
      </button>
    </div>
  )
}

const ScrollHint = ({ progress, mountStyle }: ScrollHintProps) => {
  const visible = progress < 0.05

  return (
    <div
      className="scroll-indicator"
      data-animated=""
      style={{
        position: 'absolute',
        bottom: '32px',
        left: '50%',
        transform: 'translateX(-50%)',
        textAlign: 'center',
        opacity: visible ? 1 : 0,
        pointerEvents: 'none',
        transition: 'opacity 180ms linear',
        zIndex: 2,
        ...mountStyle,
      }}
    >
      <div
        style={{
          fontSize: '10px',
          letterSpacing: '3px',
          color: 'rgba(255,255,255,0.4)',
          marginBottom: '8px',
        }}
      >
        SCROLL
      </div>
      <div
        style={{
          fontSize: '22px',
          color: 'rgba(255,255,255,0.5)',
        }}
      >
        ↓
      </div>
    </div>
  )
}

function CountUp({ to, suffix = '', duration = 1200, delay = 600 }: CountUpProps) {
  const [val, setVal] = useState(0)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const start = performance.now()
      const step = (now: number) => {
        const pct = Math.min((now - start) / duration, 1)
        const eased = pct === 1 ? 1 : 1 - Math.pow(2, -10 * pct)
        setVal(Math.floor(eased * to))
        if (pct < 1) frameRef.current = requestAnimationFrame(step)
      }
      frameRef.current = requestAnimationFrame(step)
    }, delay)

    return () => {
      window.clearTimeout(timer)
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    }
  }, [to, duration, delay])

  return <>{val.toLocaleString()}{suffix}</>
}

const LandingPage = ({ onEnter }: { onEnter: () => void }) => {
  const [frames, setFrames] = useState<ImageBitmap[]>([])
  const [loadProgress, setLoadProgress] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [progress, setProgress] = useState(0)
  const [mounted, setMounted] = useState(false)
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null)
  const framesRef = useRef<ImageBitmap[]>([])
  const primaryBtnRef = useRef<HTMLButtonElement>(null)

  const isMobile = viewportWidth < 768

  const onPrimaryEnter = () => {
    if (!primaryBtnRef.current) return
    primaryBtnRef.current.style.transform = 'translateY(-2px) scale(1.02)'
    primaryBtnRef.current.style.boxShadow = '0 8px 32px rgba(14,165,233,0.45)'
  }

  const onPrimaryLeave = () => {
    if (!primaryBtnRef.current) return
    primaryBtnRef.current.style.transform = 'translateY(0) scale(1)'
    primaryBtnRef.current.style.boxShadow = '0 2px 12px rgba(14,165,233,0.3)'
  }

  const onPrimaryDown = () => {
    if (!primaryBtnRef.current) return
    primaryBtnRef.current.style.transform = 'translateY(0) scale(0.97)'
  }

  const stagger = (delay: number, duration = 0.7): CSSProperties => ({
    opacity: mounted ? 1 : 0,
    transform: mounted ? 'none' : 'translateY(24px)',
    transition: `opacity ${duration}s cubic-bezier(0.16,1,0.3,1) ${delay}s, transform ${duration}s cubic-bezier(0.16,1,0.3,1) ${delay}s`,
    willChange: 'transform, opacity',
  })

  const staggerScale = (delay: number): CSSProperties => ({
    opacity: mounted ? 1 : 0,
    transform: mounted ? 'scale(1) translateY(0)' : 'scale(0.9) translateY(12px)',
    transition: `opacity 0.6s cubic-bezier(0.34,1.56,0.64,1) ${delay}s, transform 0.6s cubic-bezier(0.34,1.56,0.64,1) ${delay}s`,
    willChange: 'transform, opacity',
  })

  const staggerLeft = (delay: number): CSSProperties => ({
    opacity: mounted ? 1 : 0,
    transform: mounted ? 'translateX(0)' : 'translateX(-28px)',
    transition: `opacity 0.65s cubic-bezier(0.16,1,0.3,1) ${delay}s, transform 0.65s cubic-bezier(0.16,1,0.3,1) ${delay}s`,
    willChange: 'transform, opacity',
  })

  useEffect(() => {
    let timeoutId: number | null = null
    const rafId = requestAnimationFrame(() => {
      timeoutId = window.setTimeout(() => setMounted(true), 50)
    })

    return () => {
      cancelAnimationFrame(rafId)
      if (timeoutId !== null) window.clearTimeout(timeoutId)
    }
  }, [])

  useEffect(() => {
    if (!mounted) return

    const t = window.setTimeout(() => {
      document.querySelectorAll('[data-animated]').forEach((el) => {
        ;(el as HTMLElement).style.willChange = 'auto'
      })
    }, 1500)

    return () => window.clearTimeout(t)
  }, [mounted])

  useEffect(() => {
    let cancelled = false

    const video = document.createElement('video')
    video.src = carVideo
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.style.position = 'fixed'
    video.style.width = '1px'
    video.style.height = '1px'
    video.style.opacity = '0'
    video.style.pointerEvents = 'none'

    const captureFrame = async () => {
      const offscreen = document.createElement('canvas')
      offscreen.width = 960
      offscreen.height = 540

      const ctx = offscreen.getContext('2d')
      if (!ctx) {
        return createImageBitmap(offscreen, {
          imageOrientation: 'none',
          premultiplyAlpha: 'none',
          colorSpaceConversion: 'none',
        })
      }

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(video, 0, 0, offscreen.width, offscreen.height)
      return createImageBitmap(offscreen, {
        imageOrientation: 'none',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      })
    }

    const synthFrame = async (
      base: ImageBitmap | null,
      overlay?: ImageBitmap | null,
      overlayAlpha = 0
    ) => {
      const offscreen = document.createElement('canvas')
      offscreen.width = 960
      offscreen.height = 540

      const ctx = offscreen.getContext('2d')
      if (!ctx) {
        return createImageBitmap(offscreen)
      }

      if (base) {
        ctx.globalAlpha = overlay && overlayAlpha > 0 ? 1 - overlayAlpha : 1
        ctx.drawImage(base, 0, 0, offscreen.width, offscreen.height)
      } else {
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, offscreen.width, offscreen.height)
      }

      if (overlay && overlayAlpha > 0) {
        ctx.globalAlpha = overlayAlpha
        ctx.drawImage(overlay, 0, 0, offscreen.width, offscreen.height)
      }

      ctx.globalAlpha = 1
      return createImageBitmap(offscreen)
    }

    const onLoadedMetadata = async () => {
      if (cancelled) return

      const duration = video.duration
      const safeDuration = Math.max(0, duration - 0.001)
      const extracted: Array<ImageBitmap | null> = Array.from({ length: FRAME_COUNT }, () => null)

      if (!Number.isFinite(duration) || duration <= 0) {
        setFrames([])
        setLoaded(true)
        return
      }

      for (let i = 0; i < FRAME_COUNT; i++) {
        if (cancelled) break

        await new Promise<void>((resolve) => {
          let settled = false

          const finish = () => {
            if (settled) return
            settled = true
            setLoadProgress(Math.round(((i + 1) / FRAME_COUNT) * 100))
            resolve()
          }

          const onSeeked = async () => {
            if (cancelled) {
              clearTimeout(timeout)
              finish()
              return
            }

            clearTimeout(timeout)
            try {
              extracted[i] = await captureFrame()
            } catch (e) {
              console.warn(`Frame ${i} capture failed, deferring fill`)
              extracted[i] = null
            }
            finish()
          }

          // Timeout fallback — if seeked never fires, defer and fill after extraction
          const timeout = window.setTimeout(() => {
            video.removeEventListener('seeked', onSeeked)
            console.warn(`Frame ${i} timed out, deferring fill`)
            extracted[i] = null
            finish()
          }, 1200)

          const targetTime = (i / (FRAME_COUNT - 1)) * safeDuration
          video.addEventListener('seeked', onSeeked, { once: true })
          video.currentTime = targetTime
        })
      }

      if (cancelled) {
        extracted.forEach((bitmap) => {
          if (bitmap) bitmap.close()
        })
        return
      }

      for (let i = 0; i < FRAME_COUNT; i++) {
        if (extracted[i]) continue

        let prev = i - 1
        while (prev >= 0 && !extracted[prev]) prev--

        let next = i + 1
        while (next < FRAME_COUNT && !extracted[next]) next++

        if (prev >= 0 && next < FRAME_COUNT && extracted[prev] && extracted[next]) {
          const t = (i - prev) / (next - prev)
          extracted[i] = await synthFrame(extracted[prev], extracted[next], t)
          continue
        }

        if (prev >= 0 && extracted[prev]) {
          extracted[i] = await synthFrame(extracted[prev])
          continue
        }

        if (next < FRAME_COUNT && extracted[next]) {
          extracted[i] = await synthFrame(extracted[next])
          continue
        }

        extracted[i] = await synthFrame(null)
      }

      setFrames(extracted.filter((frame): frame is ImageBitmap => Boolean(frame)))
      setLoaded(true)
    }

    video.addEventListener('loadedmetadata', onLoadedMetadata)
    document.body.appendChild(video)
    video.load()

    return () => {
      cancelled = true
      video.removeEventListener('loadedmetadata', onLoadedMetadata)
      if (video.parentNode === document.body) {
        document.body.removeChild(video)
      }
    }
  }, [])

  useEffect(() => {
    framesRef.current = frames
  }, [frames])

  useEffect(() => {
    const setSize = () => {
      setViewportWidth(window.innerWidth)
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth
        canvasRef.current.height = window.innerHeight
      }
    }

    setSize()
    window.addEventListener('resize', setSize)
    return () => window.removeEventListener('resize', setSize)
  }, [loaded])

  useEffect(() => {
    if (canvasRef.current) {
      ctxRef.current = canvasRef.current.getContext('2d')
      if (ctxRef.current) {
        ctxRef.current.imageSmoothingEnabled = true
        ctxRef.current.imageSmoothingQuality = 'high'
      }
    }
  }, [loaded])

  useEffect(() => {
    return () => {
      framesRef.current.forEach((bitmap) => bitmap.close())
    }
  }, [])

  useEffect(() => {
    if (!loaded || frames.length === 0) return

    const canvas = canvasRef.current
    if (!canvas) return

    let currentIndex = 0
    let targetIndex = 0
    let rafId = 0
    let needsDraw = true
    let displayedProgress = 0

    const drawFrame = (index: number) => {
      const localCtx = ctxRef.current

      const i = Math.min(frames.length - 1, Math.max(0, Math.round(index)))
      if (!localCtx || !frames[i]) return
      localCtx.drawImage(frames[i], 0, 0, canvas.width, canvas.height)
    }

    // Draw first frame
    drawFrame(0)

    // rAF loop — smoothly lerps currentIndex toward targetIndex
    const loop = () => {
      const diff = targetIndex - currentIndex
      if (Math.abs(diff) > 0.001) {
        currentIndex += diff * 0.14
        if (Math.abs(targetIndex - currentIndex) < 0.01) {
          currentIndex = targetIndex
        }
        needsDraw = true
      }

      if (needsDraw) {
        drawFrame(currentIndex)
        needsDraw = false
      }

      const smoothedProgress = currentIndex / Math.max(1, frames.length - 1)
      if (Math.abs(smoothedProgress - displayedProgress) > 0.003) {
        displayedProgress = smoothedProgress
        setProgress(smoothedProgress)
      }

      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)

    const onScroll = () => {
      const scrollRange = Math.max(1, document.body.scrollHeight - window.innerHeight)
      const progress = window.scrollY / scrollRange
      const clamped = Math.min(1, Math.max(0, progress))
      targetIndex = clamped * (frames.length - 1)
      needsDraw = true
    }

    const onResize = () => {
      needsDraw = true
    }

    onScroll()

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(rafId)
    }
  }, [loaded, frames])

  if (!loaded) {
    return (
      <div
        style={{
          width: '100vw',
          height: '100dvh',
          background: '#000',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif',
          color: '#fff',
        }}
      >
        <div
          style={{
            fontSize: '11px',
            letterSpacing: '4px',
            color: '#38bdf8',
            marginBottom: '24px',
          }}
        >
          CITY PULSE
        </div>

        <HashLoader color="#38bdf8" size={42} speedMultiplier={1.15} />

        <div
          style={{
            fontSize: '13px',
            color: 'rgba(255,255,255,0.4)',
            marginTop: '24px',
            marginBottom: '20px',
          }}
        >
          Loading experience...
        </div>

        <div
          style={{
            width: '200px',
            height: '2px',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '2px',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              background: '#38bdf8',
              borderRadius: '2px',
              transformOrigin: 'left center',
              transform: `scaleX(${Math.max(0, Math.min(1, loadProgress / 100))})`,
              transition: 'transform 0.1s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            }}
          />
        </div>

        <div
          style={{
            fontSize: '11px',
            color: 'rgba(255,255,255,0.3)',
            marginTop: '12px',
          }}
        >
          {loadProgress}%
        </div>
      </div>
    )
  }

  const heroFadeStart = 0.14
  const heroFadeEnd = 0.24
  const heroFadeT = Math.max(0, Math.min(1, (progress - heroFadeStart) / (heroFadeEnd - heroFadeStart)))
  const heroOpacity = progress < heroFadeStart ? 1 : 1 - heroFadeT
  const heroTranslateY = heroFadeT * 18

  return (
    <div
      style={{
        height: '1200vh',
        position: 'relative',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        background: '#000',
      }}
    >
      <div
        style={{
          position: 'sticky',
          top: 0,
          height: '100dvh',
          overflow: 'hidden',
          background: '#000',
        }}
      >
        <style>
          {`
            .hero-text,
            .hero-subtitle,
            .hero-cta,
            .hero-badge,
            .landing-nav,
            .hero-tag,
            .stat-item {
              will-change: transform, opacity;
              backface-visibility: hidden;
              -webkit-backface-visibility: hidden;
              transform: translateZ(0);
            }

            .animation-done {
              will-change: auto;
            }

            :root {
              --ease-spring: cubic-bezier(0.16, 1, 0.3, 1);
              --ease-smooth: cubic-bezier(0.25, 0.46, 0.45, 0.94);
              --ease-dramatic: cubic-bezier(0.76, 0, 0.24, 1);
              --ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);
              --ease-out: cubic-bezier(0, 0, 0.2, 1);
            }

            .reveal {
              opacity: 0;
              transform: translateY(24px);
              transition: opacity 0.7s var(--ease-spring), transform 0.7s var(--ease-spring);
            }

            .reveal.visible {
              opacity: 1;
              transform: translateY(0);
            }

            .reveal-1 { transition-delay: 0.05s; }
            .reveal-2 { transition-delay: 0.12s; }
            .reveal-3 { transition-delay: 0.2s; }
            .reveal-4 { transition-delay: 0.3s; }
            .reveal-5 { transition-delay: 0.42s; }
            .reveal-6 { transition-delay: 0.56s; }

            .reveal-left {
              opacity: 0;
              transform: translateX(-32px);
              transition: opacity 0.6s var(--ease-spring), transform 0.6s var(--ease-spring);
            }

            .reveal-left.visible {
              opacity: 1;
              transform: translateX(0);
            }

            .reveal-scale {
              opacity: 0;
              transform: scale(0.88) translateY(8px);
              transition: opacity 0.5s var(--ease-bounce), transform 0.5s var(--ease-bounce);
            }

            .reveal-scale.visible {
              opacity: 1;
              transform: scale(1) translateY(0);
            }

            .hero-headline {
              position: relative;
              overflow: hidden;
              display: inline-block;
            }

            .hero-headline::after {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              bottom: 0;
              width: 60%;
              background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 50%, transparent 100%);
              transform: translateX(-180%) skewX(-15deg);
              animation: shimmer-sweep 0.8s cubic-bezier(0.16,1,0.3,1) 0.9s forwards;
              pointer-events: none;
            }

            @keyframes shimmer-sweep {
              from { transform: translateX(-180%) skewX(-15deg); }
              to { transform: translateX(260%) skewX(-15deg); }
            }

            .cta-primary {
              position: relative;
              isolation: isolate;
            }

            .cta-primary::before {
              content: '';
              position: absolute;
              inset: -2px;
              border-radius: inherit;
              background: inherit;
              filter: blur(12px);
              opacity: 0;
              z-index: -1;
              animation: cta-breathe 2.5s ease-in-out 1.2s infinite alternate;
            }

            @keyframes cta-breathe {
              from { opacity: 0; transform: scale(0.95); }
              to { opacity: 0.35; transform: scale(1.05); }
            }

            @keyframes float-bob {
              0%, 100% { transform: translate3d(-50%, 0, 0); }
              50% { transform: translate3d(-50%, 7px, 0); }
            }

            @keyframes fadeInUp {
              from { opacity: 0; transform: translate3d(-50%, 16px, 0); }
              to { opacity: 1; transform: translate3d(-50%, 0, 0); }
            }

            .scroll-indicator {
              animation:
                float-bob 2s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite,
                fadeInUp 0.6s cubic-bezier(0.16,1,0.3,1) 0.85s both;
            }
          `}
        </style>

        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
          }}
        />

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            opacity: mounted ? 1 : 0,
            transition: 'opacity 1.2s cubic-bezier(0.16,1,0.3,1) 0.1s',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse 80% 80% at 50% 50%, transparent 40%, rgba(0,0,0,0.5) 100%)',
            opacity: mounted ? 1 : 0,
            transition: 'opacity 2s ease 0.5s',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            opacity: Math.max(0, Math.min(1, heroOpacity)),
            transform: `translate3d(0, ${heroTranslateY}px, 0)`,
            transition: 'opacity 0.18s var(--ease-smooth), transform 0.18s var(--ease-smooth)',
            pointerEvents: heroOpacity > 0.05 ? 'auto' : 'none',
          }}
        >
          <div
            className="landing-nav"
            data-animated=""
            style={{
              position: 'absolute',
              top: isMobile ? 16 : 24,
              left: isMobile ? 16 : 28,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 3,
              color: '#38bdf8',
              textTransform: 'uppercase',
              ...stagger(0.0, 0.5),
            }}
          >
            CITY PULSE
          </div>

          <div
            style={{
              position: 'absolute',
              top: isMobile ? '54%' : '56%',
              right: isMobile ? '6%' : '10%',
              left: isMobile ? '6%' : 'auto',
              maxWidth: isMobile ? 'none' : 540,
              transform: 'translateY(-50%)',
            }}
          >
            <div
              className="hero-badge hero-tag"
              data-animated=""
              style={{
                fontSize: 11,
                letterSpacing: 4,
                color: '#38bdf8',
                fontWeight: 700,
                textTransform: 'uppercase',
                marginBottom: 12,
                ...staggerScale(0.08),
              }}
            >
              CITY PULSE
            </div>

            <h1
              className="hero-headline hero-text"
              data-animated=""
              style={{
                fontSize: 'clamp(36px, 5.6vw, 74px)',
                fontWeight: 800,
                color: '#ffffff',
                lineHeight: 1.05,
                margin: 0,
              }}
            >
              <span style={{ display: 'block', ...stagger(0.15, 0.8) }}>Cities never sleep.</span>
              <span style={{ display: 'block', ...staggerLeft(0.22) }}>Control the pulse.</span>
            </h1>

            <p
              className="hero-subtitle"
              data-animated=""
              style={{
                fontSize: 16,
                color: 'rgba(255,255,255,0.7)',
                lineHeight: 1.7,
                marginTop: 14,
                marginBottom: 0,
                ...stagger(0.35, 0.7),
              }}
            >
              Millions of movement decisions happen every second. Simulate, adjust, and understand the city as one living system.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 24, flexWrap: 'wrap' }}>
              <button
                ref={primaryBtnRef}
                type="button"
                className="hero-cta cta-primary"
                data-animated=""
                onClick={onEnter}
                onMouseEnter={onPrimaryEnter}
                onMouseLeave={onPrimaryLeave}
                onMouseDown={onPrimaryDown}
                onMouseUp={onPrimaryEnter}
                style={{
                  padding: isMobile ? '13px 18px' : '14px 30px',
                  minWidth: isMobile ? '100%' : 224,
                  borderRadius: 10,
                  border: '1px solid rgba(56,189,248,0.45)',
                  background: 'linear-gradient(135deg, rgba(14,165,233,0.9), rgba(2,132,199,0.85))',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 800,
                  letterSpacing: 2,
                  cursor: 'pointer',
                  boxShadow: '0 2px 12px rgba(14,165,233,0.3)',
                  transition: 'transform 0.2s cubic-bezier(0.16,1,0.3,1), box-shadow 0.2s cubic-bezier(0.16,1,0.3,1)',
                  willChange: 'transform',
                  ...staggerScale(0.48),
                }}
              >
                ENTER SIMULATION →
              </button>

              <button
                type="button"
                className="hero-cta"
                data-animated=""
                onClick={() => window.scrollTo({ top: window.innerHeight * 1.2, behavior: 'smooth' })}
                style={{
                  padding: isMobile ? '13px 18px' : '14px 22px',
                  width: isMobile ? '100%' : 'auto',
                  borderRadius: 10,
                  border: '1px solid rgba(226,232,240,0.25)',
                  background: 'rgba(15,23,42,0.3)',
                  color: 'rgba(226,232,240,0.9)',
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 1.4,
                  cursor: 'pointer',
                  ...stagger(0.54, 0.6),
                }}
              >
                Explore Story
              </button>
            </div>

            <div
              data-animated=""
              style={{
                display: 'flex',
                  gap: isMobile ? 14 : 20,
                marginTop: 18,
                  flexWrap: 'wrap',
                ...stagger(0.62, 0.6),
              }}
            >
              <div className="stat-item">
                <div style={{ fontSize: 22, fontWeight: 700, color: '#f8fafc' }}><CountUp to={10000} suffix="+" delay={700} /></div>
                <div style={{ fontSize: 10, letterSpacing: 1.5, color: 'rgba(148,163,184,0.8)', textTransform: 'uppercase' }}>Daily Trips</div>
              </div>
              <div className="stat-item">
                <div style={{ fontSize: 22, fontWeight: 700, color: '#f8fafc' }}><CountUp to={99} suffix="%" delay={780} /></div>
                <div style={{ fontSize: 10, letterSpacing: 1.5, color: 'rgba(148,163,184,0.8)', textTransform: 'uppercase' }}>Coverage</div>
              </div>
              <div className="stat-item">
                <div style={{ fontSize: 22, fontWeight: 700, color: '#f8fafc' }}><CountUp to={24} suffix="/7" delay={860} /></div>
                <div style={{ fontSize: 10, letterSpacing: 1.5, color: 'rgba(148,163,184,0.8)', textTransform: 'uppercase' }}>Live Sim</div>
              </div>
            </div>
          </div>
        </div>

        <ScrollText
          progress={progress}
          showAt={0.18}
          hideAt={0.36}
          subtitle="THE PROBLEM"
          title="Demand and supply never align."
          body="Rush hour creates chaos. Empty zones starve. Prices spike."
          align="right"
        />

        <ScrollText
          progress={progress}
          showAt={0.36}
          hideAt={0.54}
          subtitle="THE QUESTION"
          title="What if you could see the whole system?"
          body="Every vehicle. Every zone. Every decision — in real time."
          align="left"
        />

        <ScrollText
          progress={progress}
          showAt={0.54}
          hideAt={0.72}
          subtitle="THE SIMULATION"
          title="Simulate. Adjust. Understand."
          body="Change fleet size, surge pricing, weather — watch the city respond."
          align="right"
        />

        <FinalCTA progress={progress} showAt={0.8} onEnter={onEnter} />
        <ScrollHint progress={progress} mountStyle={stagger(0.72, 0.5)} />
      </div>
    </div>
  )
}

export { LandingPage }
