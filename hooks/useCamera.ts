'use client'
import { useRef, useState } from 'react'

export type CameraDebugInfo = {
  label: string
  deviceId: string
  videoWidth?: number
  videoHeight?: number
  zoom?: {
    min?: number
    max?: number
    current?: number
  }
  width?: unknown
  height?: unknown
  aspectRatio?: unknown
  facingMode?: unknown
}

type ZoomCapabilities = MediaTrackCapabilities & {
  zoom?: {
    min?: number
    max?: number
  }
}

type ZoomSettings = MediaTrackSettings & {
  zoom?: number
}

const getWideCameraScore = (label: string) => {
  const value = label.toLowerCase()
  let score = 0
  if (/ultra|超広角|0\.5|0,5/.test(value)) score += 100
  if (/wide|広角/.test(value)) score += 40
  if (/front|前面|フロント/.test(value)) score += 20
  if (/back|rear|背面/.test(value)) score -= 1000
  return score
}
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cameraDebug, setCameraDebug] = useState<CameraDebugInfo | null>(null)

  const stopStream = (target: MediaStream | null) => {
    target?.getTracks().forEach((track) => track.stop())
  }

  const getConstraints = (deviceId?: string): MediaStreamConstraints => ({
    video: {
      facingMode: 'user',
      width: { ideal: 1080 },
      height: { ideal: 1920 },
      aspectRatio: { ideal: 9 / 16 },
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
    } as MediaTrackConstraints,
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  })

  const applyMinZoom = async (videoTrack: MediaStreamTrack) => {
    const capabilities = videoTrack.getCapabilities() as ZoomCapabilities
    console.log('[Camera] capabilities', {
      zoom: capabilities.zoom,
      width: capabilities.width,
      height: capabilities.height,
      aspectRatio: capabilities.aspectRatio,
      facingMode: capabilities.facingMode,
      deviceId: capabilities.deviceId,
      label: videoTrack.label,
    })

    try {
      const minZoom = capabilities.zoom?.min ?? 1
      await videoTrack.applyConstraints({
        advanced: [{ zoom: minZoom } as MediaTrackConstraintSet],
      })
    } catch (err) {
      console.warn('[Camera] apply min zoom failed', err)
    }
  }

  const updateDebug = (mediaStream: MediaStream) => {
    const videoTrack = mediaStream.getVideoTracks()[0]
    const capabilities = videoTrack?.getCapabilities() as ZoomCapabilities | undefined
    const settings = videoTrack?.getSettings() as ZoomSettings | undefined

    setCameraDebug({
      label: videoTrack?.label || settings?.deviceId || 'unknown camera',
      deviceId: settings?.deviceId || '',
      videoWidth: videoRef.current?.videoWidth,
      videoHeight: videoRef.current?.videoHeight,
      zoom: {
        min: capabilities?.zoom?.min,
        max: capabilities?.zoom?.max,
        current: settings?.zoom,
      },
      width: capabilities?.width,
      height: capabilities?.height,
      aspectRatio: capabilities?.aspectRatio,
      facingMode: capabilities?.facingMode ?? settings?.facingMode,
    })
  }

  const selectWideFrontDevice = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      const videoInputs = devices.filter((device) => device.kind === 'videoinput')
      console.log('[Camera] video inputs', videoInputs.map((device) => ({
        label: device.label,
        deviceId: device.deviceId,
      })))

      return videoInputs
        .map((device) => ({ device, score: getWideCameraScore(device.label) }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score)[0]?.device ?? null
    } catch (err) {
      console.warn('[Camera] enumerateDevices failed', err)
      return null
    }
  }
  const startCamera = async () => {
    setError(null)
    try {
      let mediaStream = await navigator.mediaDevices.getUserMedia(getConstraints())
      const wideDevice = await selectWideFrontDevice()

      if (wideDevice?.deviceId) {
        try {
          const wideStream = await navigator.mediaDevices.getUserMedia(getConstraints(wideDevice.deviceId))
          stopStream(mediaStream)
          mediaStream = wideStream
        } catch (err) {
          console.warn('[Camera] wide device retry failed', err)
        }
      }

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
        const videoTrack = mediaStream.getVideoTracks()[0]
        await applyMinZoom(videoTrack)
        await videoRef.current.play().catch(() => {})
        updateDebug(mediaStream)
      }
      setStream(mediaStream)
      setIsReady(true)
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'カメラの使用が許可されていません。設定でカメラへのアクセスを許可してください。'
          : 'カメラを起動できませんでした。'
      setError(msg)
    }
  }
  const stopCamera = () => {
    if (stream) {
      stopStream(stream)
      setStream(null)
    }
    setCameraDebug(null)
    setIsReady(false)
  }
  return { videoRef, stream, isReady, error, cameraDebug, startCamera, stopCamera }
}
