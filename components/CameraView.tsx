'use client'
import { useEffect, useRef, useState } from 'react'
import type { CameraDebugInfo } from '@/hooks/useCamera'

type BeautyLevel = 1 | 2 | 3
type FramingMode = 'standard' | 'slight' | 'wide'

const BEAUTY_LEVELS: BeautyLevel[] = [1, 2, 3]
const FRAMING_MODES: Array<{ key: FramingMode; label: string; crop: number }> = [
  { key: 'standard', label: '標準', crop: 1 },
  { key: 'slight', label: '少し引き', crop: 0.9 },
  { key: 'wide', label: 'かなり引き', crop: 0 },
]

const BEAUTY_STRENGTH = {
  1: {
    base: 'brightness(1.07) contrast(0.95) saturate(0.94)',
    skin: 0.05,
    shine: 0.025,
    outer: 0.04,
    blonde: 0.045,
    tips: 0.08,
  },
  2: {
    base: 'brightness(1.1) contrast(0.93) saturate(0.92)',
    skin: 0.08,
    shine: 0.04,
    outer: 0.06,
    blonde: 0.06,
    tips: 0.1,
  },
  3: {
    base: 'brightness(1.13) contrast(0.91) saturate(0.9)',
    skin: 0.08,
    shine: 0.055,
    outer: 0.08,
    blonde: 0.075,
    tips: 0.12,
  },
} satisfies Record<BeautyLevel, {
  base: string
  skin: number
  shine: number
  outer: number
  blonde: number
  tips: number
}>

function withSavedContext(ctx: CanvasRenderingContext2D, draw: () => void) {
  ctx.save()
  draw()
  ctx.restore()
}

function fillRoundedHairPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  flip: boolean,
) {
  ctx.beginPath()
  if (flip) {
    ctx.moveTo(x + width, y)
    ctx.bezierCurveTo(x + width * 0.12, y + height * 0.04, x, y + height * 0.34, x + width * 0.1, y + height)
    ctx.lineTo(x + width * 0.9, y + height)
    ctx.bezierCurveTo(x + width * 0.72, y + height * 0.52, x + width * 0.78, y + height * 0.18, x + width, y)
  } else {
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x + width * 0.88, y + height * 0.04, x + width, y + height * 0.34, x + width * 0.9, y + height)
    ctx.lineTo(x + width * 0.1, y + height)
    ctx.bezierCurveTo(x + width * 0.28, y + height * 0.52, x + width * 0.22, y + height * 0.18, x, y)
  }
  ctx.closePath()
}

function resizeCanvasToDisplaySize(canvas: HTMLCanvasElement) {
  const parentRect = canvas.parentElement?.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const displayWidth = Math.max(1, Math.round(parentRect?.width || window.innerWidth))
  const displayHeight = Math.max(1, Math.round(parentRect?.height || window.innerHeight))
  const width = Math.round(displayWidth * dpr)
  const height = Math.round(displayHeight * dpr)

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }

  return { displayWidth, displayHeight, dpr }
}

function drawVideoCover(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  displayWidth: number,
  displayHeight: number,
  crop = 1,
) {
  const videoWidth = video.videoWidth || 640
  const videoHeight = video.videoHeight || 1280
  const coverScale = Math.max(displayWidth / videoWidth, displayHeight / videoHeight)
  const containScale = Math.min(displayWidth / videoWidth, displayHeight / videoHeight)
  const scale = containScale + (coverScale - containScale) * crop
  const outputWidth = videoWidth * scale
  const outputHeight = videoHeight * scale
  const outputX = (displayWidth - outputWidth) / 2
  const outputY = (displayHeight - outputHeight) / 2

  ctx.drawImage(video, outputX, outputY, outputWidth, outputHeight)

  return { x: outputX, y: outputY, width: outputWidth, height: outputHeight }
}

function drawHairColorCorrection(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  width: number,
  height: number,
  level: BeautyLevel,
  crop: number,
) {
  const strength = BEAUTY_STRENGTH[level]

  withSavedContext(ctx, () => {
    ctx.globalAlpha = strength.outer
    ctx.globalCompositeOperation = 'multiply'
    const outer = ctx.createRadialGradient(
      width * 0.5,
      height * 0.22,
      width * 0.16,
      width * 0.5,
      height * 0.24,
      width * 0.68,
    )
    outer.addColorStop(0, 'rgba(58, 40, 28, 0)')
    outer.addColorStop(0.52, 'rgba(64, 42, 30, 0.16)')
    outer.addColorStop(1, 'rgba(34, 24, 20, 0.42)')
    ctx.fillStyle = outer
    ctx.fillRect(0, 0, width, height * 0.62)
  })

  withSavedContext(ctx, () => {
    ctx.globalAlpha = Math.min(0.05, strength.outer * 0.55)
    const calmRedness = ctx.createRadialGradient(
      width * 0.5,
      height * 0.28,
      width * 0.15,
      width * 0.5,
      height * 0.28,
      width * 0.72,
    )
    calmRedness.addColorStop(0, 'rgba(42, 74, 66, 0)')
    calmRedness.addColorStop(0.55, 'rgba(42, 74, 66, 0.025)')
    calmRedness.addColorStop(1, 'rgba(28, 44, 42, 0)')
    ctx.fillStyle = calmRedness
    ctx.fillRect(0, 0, width, height * 0.55)
  })

  ;[
    { x: width * 0.34, y: height * 0.18, r: width * 0.36, alpha: strength.shine },
    { x: width * 0.62, y: height * 0.34, r: width * 0.42, alpha: strength.shine * 0.65 },
  ].forEach((spot) => {
    withSavedContext(ctx, () => {
      ctx.globalAlpha = Math.min(0.06, spot.alpha)
      const shine = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.r)
      shine.addColorStop(0, 'rgba(255, 238, 205, 0.55)')
      shine.addColorStop(0.42, 'rgba(255, 244, 222, 0.22)')
      shine.addColorStop(1, 'rgba(255, 255, 255, 0)')
      ctx.fillStyle = shine
      ctx.fillRect(0, 0, width, height * 0.62)
    })
  })

  const panels = [
    { x: width * 0.12, flip: false },
    { x: width * 0.64, flip: true },
  ]

  panels.forEach(({ x, flip }) => {
    const y = height * 0.22
    const panelWidth = width * 0.24
    const panelHeight = height * 0.48

    withSavedContext(ctx, () => {
      fillRoundedHairPanel(ctx, x, y, panelWidth, panelHeight, flip)
      ctx.clip()
      ctx.fillStyle = `rgba(178, 158, 222, ${Math.min(0.035, strength.blonde * 0.35)})`
      ctx.fillRect(x, y, panelWidth, panelHeight)
      const centerX = x + panelWidth * (flip ? 0.45 : 0.55)
      const centerY = y + panelHeight * 0.42
      const blonde = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, panelWidth * 0.95)
      blonde.addColorStop(0, `rgba(244, 229, 190, ${Math.min(0.08, strength.blonde)})`)
      blonde.addColorStop(0.58, `rgba(255, 244, 216, ${Math.min(0.045, strength.blonde * 0.5)})`)
      blonde.addColorStop(1, 'rgba(255, 255, 255, 0)')
      ctx.fillStyle = blonde
      ctx.fillRect(x, y, panelWidth, panelHeight)
    })
  })

  const tipShift = Math.max(3, Math.round(width * 0.018 * level))
  const tipY = height * 0.66
  const tipHeight = height * 0.24

  ;[
    { x: width * 0.06, width: width * 0.34, shift: tipShift, flip: false },
    { x: width * 0.6, width: width * 0.34, shift: -tipShift, flip: true },
  ].forEach((tip) => {
    withSavedContext(ctx, () => {
      fillRoundedHairPanel(ctx, tip.x, tipY, tip.width, tipHeight, tip.flip)
      ctx.clip()
      ctx.globalAlpha = strength.tips
      ctx.translate(tip.shift, 0)
      drawVideoCover(ctx, video, width, height, crop)
      ctx.translate(-tip.shift, 0)
      ctx.globalAlpha = strength.tips * 0.55
      ctx.globalCompositeOperation = 'multiply'
      const shadow = ctx.createRadialGradient(
        tip.x + tip.width * 0.5,
        tipY + tipHeight * 0.35,
        0,
        tip.x + tip.width * 0.5,
        tipY + tipHeight * 0.35,
        tip.width * 0.9,
      )
      shadow.addColorStop(0, 'rgba(58, 42, 32, 0.12)')
      shadow.addColorStop(1, 'rgba(28, 22, 18, 0)')
      ctx.fillStyle = shadow
      ctx.fillRect(tip.x, tipY, tip.width, tipHeight)
    })
  })
}
interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement>
  isReady: boolean
  error: string | null
  onStart: () => void
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void
  debugInfo?: CameraDebugInfo | null
  showDebug?: boolean
  controlsVisible?: boolean
}
export default function CameraView({
  videoRef,
  isReady,
  error,
  onStart,
  onCanvasReady,
  debugInfo,
  showDebug = true,
  controlsVisible = true,
}: CameraViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number | null>(null)
  const [beautyOn, setBeautyOn] = useState(true)
  const [beautyLevel, setBeautyLevel] = useState<BeautyLevel>(2)
  const [framingMode, setFramingMode] = useState<FramingMode>('slight')
  const [debugOpen, setDebugOpen] = useState(false)
  useEffect(() => {
    onCanvasReady?.(canvasRef.current)
    return () => onCanvasReady?.(null)
  }, [isReady, onCanvasReady])
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const onLoadedMetadata = () => {
      video.play().catch(() => {})
    }
    video.addEventListener('loadedmetadata', onLoadedMetadata)
    return () => video.removeEventListener('loadedmetadata', onLoadedMetadata)
  }, [videoRef])
  useEffect(() => {
    if (!isReady) return
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const draw = () => {
      if (video.readyState >= 2) {
        const { displayWidth, displayHeight, dpr } = resizeCanvasToDisplaySize(canvas)
        const crop = FRAMING_MODES.find((mode) => mode.key === framingMode)?.crop ?? 1
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, displayWidth, displayHeight)
        ctx.clearRect(0, 0, displayWidth, displayHeight)
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, displayWidth, displayHeight)
        if (beautyOn) {
          const strength = BEAUTY_STRENGTH[beautyLevel]
          ctx.filter = strength.base
          const videoRect = drawVideoCover(ctx, video, displayWidth, displayHeight, crop)
          ctx.filter = 'none'
          withSavedContext(ctx, () => {
            ctx.beginPath()
            ctx.rect(videoRect.x, videoRect.y, videoRect.width, videoRect.height)
            ctx.clip()
            ctx.fillStyle = `rgba(255, 200, 150, ${strength.skin})`
            ctx.fillRect(0, 0, displayWidth, displayHeight)
            drawHairColorCorrection(ctx, video, displayWidth, displayHeight, beautyLevel, crop)
          })
        } else {
          ctx.filter = 'none'
          drawVideoCover(ctx, video, displayWidth, displayHeight, crop)
        }
      }
      animRef.current = requestAnimationFrame(draw)
    }
    animRef.current = requestAnimationFrame(draw)
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [isReady, videoRef, beautyOn, beautyLevel, framingMode])
  return (
    <>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="camera-view absolute inset-0 h-full w-full object-cover"
        style={{
          opacity: 0,
          pointerEvents: 'none',
        }}
      />
      {!isReady && controlsVisible && (
        <div className="camera-settings-panel pc-side-panel pre-camera-controls">
          <div className="camera-settings-group">
            <button
              onClick={() => setBeautyOn(v => !v)}
              className="rounded-full px-3 py-1 text-xs text-white active:opacity-70"
              style={{
                background: beautyOn ? 'rgba(255,150,100,0.8)' : 'rgba(255,255,255,0.16)',
              }}
            >
              {beautyOn ? '美肌・美髪ON' : '補正OFF'}
            </button>
            {beautyOn && (
              <div className="flex overflow-hidden rounded-full border border-white/20 bg-black/20">
                {BEAUTY_LEVELS.map(level => (
                  <button
                    key={level}
                    onClick={() => setBeautyLevel(level)}
                    className="min-w-8 px-2 py-1 text-[11px] text-white active:opacity-70"
                    style={{
                      background: beautyLevel === level ? 'rgba(255,255,255,0.24)' : 'transparent',
                    }}
                  >
                    {level === 1 ? '弱' : level === 2 ? '中' : '強'}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="camera-settings-group">
            <div className="text-[10px] tracking-widest text-white/45">画角</div>
            <div className="flex overflow-hidden rounded-full border border-white/20 bg-black/25">
              {FRAMING_MODES.map((mode) => (
                <button
                  key={mode.key}
                  onClick={() => setFramingMode(mode.key)}
                  className="px-2.5 py-1 text-[11px] text-white active:opacity-70"
                  style={{
                    background: framingMode === mode.key ? 'rgba(255,255,255,0.24)' : 'transparent',
                  }}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {isReady && (
        <>
          <canvas
            ref={canvasRef}
            className="camera-view absolute inset-0 h-full w-full"
            style={{
              display: 'block',
              objectFit: 'cover',
            }}
          />
          {controlsVisible && (
            <div className="camera-settings-panel pc-side-panel">
              <div className="camera-settings-group">
                <button
                  onClick={() => setBeautyOn(v => !v)}
                  className="rounded-full px-3 py-1 text-xs text-white active:opacity-70"
                  style={{
                    background: beautyOn ? 'rgba(255,150,100,0.8)' : 'rgba(255,255,255,0.16)',
                  }}
                >
                  {beautyOn ? '美肌・美髪ON' : '補正OFF'}
                </button>
                {beautyOn && (
                  <div className="flex overflow-hidden rounded-full border border-white/20 bg-black/20">
                    {BEAUTY_LEVELS.map(level => (
                      <button
                        key={level}
                        onClick={() => setBeautyLevel(level)}
                        className="min-w-8 px-2 py-1 text-[11px] text-white active:opacity-70"
                        style={{
                          background: beautyLevel === level ? 'rgba(255,255,255,0.24)' : 'transparent',
                        }}
                      >
                        {level === 1 ? '弱' : level === 2 ? '中' : '強'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="camera-settings-group">
                <div className="text-[10px] tracking-widest text-white/45">画角</div>
                <div className="flex overflow-hidden rounded-full border border-white/20 bg-black/25">
                  {FRAMING_MODES.map((mode) => (
              <button
                key={mode.key}
                onClick={() => setFramingMode(mode.key)}
                className="px-2.5 py-1 text-[11px] text-white active:opacity-70"
                style={{
                  background: framingMode === mode.key ? 'rgba(255,255,255,0.24)' : 'transparent',
                }}
              >
                {mode.label}
              </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {showDebug && (
            <div
              className="camera-debug-panel pc-side-panel"
            >
              <button
                onClick={() => setDebugOpen((value) => !value)}
                className="ml-auto block rounded-full border border-white/20 bg-black/35 px-2 py-1 text-white/70 active:opacity-70"
              >
                DBG
              </button>
              {debugOpen && (
                <div className="mt-1 rounded-md border border-white/15 bg-black/70 p-2 leading-relaxed">
                  <div>mode: {FRAMING_MODES.find((mode) => mode.key === framingMode)?.label}</div>
                  <div>video: {videoRef.current?.videoWidth || debugInfo?.videoWidth || '-'} x {videoRef.current?.videoHeight || debugInfo?.videoHeight || '-'}</div>
                  <div>device: {debugInfo?.label || '-'}</div>
                  <div>zoom: {debugInfo?.zoom?.current ?? '-'} / {debugInfo?.zoom?.min ?? '-'}-{debugInfo?.zoom?.max ?? '-'}</div>
                  <div>facing: {String(debugInfo?.facingMode ?? '-')}</div>
                </div>
              )}
            </div>
          )}
        </>
      )}
      {!isReady && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-10 gap-6 px-8">
          <div className="text-white/60 text-sm tracking-widest uppercase">
            Prompter
          </div>
          {error ? (
            <>
              <p className="text-white/80 text-center text-sm leading-relaxed">
                {error}
              </p>
              <button
                onClick={onStart}
                className="mt-2 px-8 py-3 border border-white/30 text-white text-sm tracking-widest rounded-full active:opacity-70 transition-opacity"
              >
                再試行
              </button>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full border border-white/20 flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8 text-white/60">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
                </svg>
              </div>
              <button
                onClick={onStart}
                className="px-10 py-4 bg-white text-black text-sm font-medium tracking-widest rounded-full active:opacity-70 transition-opacity"
              >
                カメラを起動
              </button>
              <p className="text-white/30 text-xs text-center leading-relaxed">
                カメラとマイクの使用許可が必要です
              </p>
            </>
          )}
        </div>
      )}
    </>
  )
}
