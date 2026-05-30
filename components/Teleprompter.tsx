'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import CameraView from './CameraView'
import ControlPanel from './ControlPanel'
import ScriptEditor from './ScriptEditor'
import ScriptOverlay from './ScriptOverlay'
import { useAutoScroll } from '@/hooks/useAutoScroll'
import { useCamera } from '@/hooks/useCamera'
import { useRecorder } from '@/hooks/useRecorder'
import { loadScript, saveScript } from '@/lib/storage'

const RECORDING_COUNTDOWN_SECONDS = 3

export default function Teleprompter() {
  const [script, setScript] = useState('')
  const [fontSize, setFontSize] = useState(24)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isRecordingStarting, setIsRecordingStarting] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const startTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const scriptContainerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const { videoRef, stream, isReady, error, cameraDebug, startCamera } = useCamera()
  const {
    recorderState,
    videoUrl,
    saveStatus,
    isSupported: isRecordSupported,
    startRecording,
    stopRecording,
    saveVideo,
    resetRecording,
  } = useRecorder(stream, canvasRef)
  const { isScrolling, speed, setSpeed, startScroll, stopScroll, resetScroll } =
    useAutoScroll(scriptContainerRef as React.RefObject<HTMLDivElement>)

  useEffect(() => {
    setScript(loadScript())
  }, [])

  useEffect(() => {
    return () => {
      if (startTimerRef.current) clearTimeout(startTimerRef.current)
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current)
    }
  }, [])

  const handleSaveScript = (text: string) => {
    setScript(text)
    saveScript(text)
    setIsEditorOpen(false)
  }

  const handleToggleScroll = () => {
    if (isScrolling) {
      stopScroll()
    } else {
      startScroll()
    }
  }

  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement | null) => {
    canvasRef.current = canvas
  }, [])

  const handleStartRecording = () => {
    if (isRecordingStarting || recorderState !== 'idle') return

    stopScroll()
    setCountdown(RECORDING_COUNTDOWN_SECONDS)
    setIsRecordingStarting(true)

    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current)
    countdownTimerRef.current = setInterval(() => {
      setCountdown((value) => {
        if (value === null) return null
        return Math.max(1, value - 1)
      })
    }, 1000)

    if (startTimerRef.current) clearTimeout(startTimerRef.current)
    startTimerRef.current = setTimeout(() => {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current)
        countdownTimerRef.current = null
      }

      startTimerRef.current = null
      setCountdown(null)
      const didStart = startRecording()

      if (didStart) {
        startScroll()
      }

      setIsRecordingStarting(false)
    }, RECORDING_COUNTDOWN_SECONDS * 1000)
  }

  const handleStopRecording = () => {
    stopRecording()
    stopScroll()
  }

  return (
    <div className="prompter-viewport">
      <div className="prompter-stage">
        <CameraView
          videoRef={videoRef}
          isReady={isReady}
          error={error}
          onStart={startCamera}
          onCanvasReady={handleCanvasReady}
          debugInfo={cameraDebug}
          showDebug={recorderState !== 'recording'}
          controlsVisible={recorderState !== 'recording'}
        />

        {isReady && (
          <ScriptOverlay
            script={script}
            containerRef={scriptContainerRef as React.RefObject<HTMLDivElement>}
            fontSize={fontSize}
            visible
          />
        )}

        {isRecordingStarting && countdown !== null && (
          <div className="recording-countdown">
            <span className="recording-countdown-number">{countdown}</span>
            <span>秒後に録画開始</span>
          </div>
        )}

        {recorderState === 'recording' && (
          <>
            <div
              className="absolute z-40 flex items-center gap-2"
              style={{
                top: 'calc(env(safe-area-inset-top, 0px) + 24px)',
                left: '20px',
              }}
            >
              <div className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
              <span className="text-xs tracking-widest text-white/70">REC</span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                handleStopRecording()
              }}
              className="recording-stop-button"
            >
              <span className="recording-stop-icon" />
              <span>録画停止</span>
            </button>
          </>
        )}

        {recorderState !== 'recording' && (
          <div onClick={(e) => e.stopPropagation()}>
            <ControlPanel
              isScrolling={isScrolling}
              speed={speed}
              fontSize={fontSize}
              recorderState={recorderState}
              saveStatus={saveStatus}
              videoUrl={videoUrl}
              isRecordSupported={isReady && isRecordSupported}
              isRecordingStarting={isRecordingStarting}
              onToggleScroll={handleToggleScroll}
              onResetScroll={resetScroll}
              onSpeedChange={setSpeed}
              onFontSizeChange={setFontSize}
              onStartRecording={handleStartRecording}
              onSaveVideo={saveVideo}
              onResetRecording={resetRecording}
              onEditScript={() => setIsEditorOpen(true)}
            />
          </div>
        )}

        {isEditorOpen && (
          <div onClick={(e) => e.stopPropagation()}>
            <ScriptEditor
              initialScript={script}
              onSave={handleSaveScript}
              onClose={() => setIsEditorOpen(false)}
            />
          </div>
        )}
      </div>
    </div>
  )
}
