'use client'

import { useRef, useState } from 'react'
import type { RefObject } from 'react'

export type RecorderState = 'idle' | 'recording' | 'stopped'
export type SaveStatus = 'idle' | 'saving' | 'shared' | 'downloaded' | 'failed'

function getBestMimeType(): string {
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=h264,aac',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ]

  if (typeof MediaRecorder === 'undefined') return 'video/mp4'

  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type
  }

  return ''
}

function isAppleMobileSafari() {
  if (typeof navigator === 'undefined') return false

  const ua = navigator.userAgent
  const isAppleMobile =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

  return isAppleMobile && /Safari/.test(ua)
}

function buildRecordingStream(
  cameraStream: MediaStream,
  canvas: HTMLCanvasElement | null,
) {
  const canvasStream =
    canvas && 'captureStream' in canvas
      ? canvas.captureStream(30)
      : new MediaStream(cameraStream.getVideoTracks())
  const audioTracks = cameraStream.getAudioTracks()

  audioTracks.forEach((track) => {
    if (!canvasStream.getAudioTracks().some((audioTrack) => audioTrack.id === track.id)) {
      canvasStream.addTrack(track)
    }
  })

  console.log('[Recorder] audioTracks:', audioTracks.length)
  console.log('[Recorder] recording tracks:', {
    video: canvasStream.getVideoTracks().length,
    audio: canvasStream.getAudioTracks().length,
  })

  return canvasStream
}

export function useRecorder(
  stream: MediaStream | null,
  canvasRef?: RefObject<HTMLCanvasElement | null>,
) {
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const [recorderState, setRecorderState] = useState<RecorderState>('idle')
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [isSupported, setIsSupported] = useState(true)
  const mimeTypeRef = useRef('')
  const videoBlobRef = useRef<Blob | null>(null)

  const getFileName = () => {
    const stamp = new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\..+/, '')
      .replace('T', '-')
    const ext = mimeTypeRef.current.includes('webm') ? 'webm' : 'mp4'

    return `prompter-${stamp}.${ext}`
  }

  const startRecording = () => {
    if (!stream) return false

    if (typeof MediaRecorder === 'undefined') {
      setIsSupported(false)
      return false
    }

    if (videoUrl) {
      URL.revokeObjectURL(videoUrl)
      setVideoUrl(null)
    }

    videoBlobRef.current = null
    setSaveStatus('idle')
    chunksRef.current = []

    const mimeType = getBestMimeType()
    mimeTypeRef.current = mimeType
    const recordingStream = buildRecordingStream(stream, canvasRef?.current ?? null)

    try {
      const recorder = new MediaRecorder(
        recordingStream,
        mimeType ? { mimeType } : undefined,
      )

      recorder.ondataavailable = (e: BlobEvent) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      recorder.onstop = () => {
        const blobType = mimeTypeRef.current || 'video/mp4'
        const blob = new Blob(chunksRef.current, { type: blobType })
        const url = URL.createObjectURL(blob)

        videoBlobRef.current = blob
        setVideoUrl(url)
        setSaveStatus('idle')
        setRecorderState('stopped')
      }

      recorder.onerror = () => {
        setRecorderState('idle')
      }

      recorder.start(1000)
      recorderRef.current = recorder
      setRecorderState('recording')
      return true
    } catch (err) {
      console.error('[Recorder] start failed', err)
      setIsSupported(false)
      return false
    }
  }

  const stopRecording = () => {
    if (recorderRef.current && recorderState === 'recording') {
      recorderRef.current.stop()
      recorderRef.current = null
    }
  }

  const saveVideo = async () => {
    if (!videoUrl || !videoBlobRef.current) return

    const fileName = getFileName()
    const blob = videoBlobRef.current
    const file = new File([blob], fileName, {
      type: blob.type || mimeTypeRef.current || 'video/mp4',
    })
    const shareData: ShareData & { files?: File[] } = {
      title: 'Prompter video',
      text: '保存先で動画を確認してください。',
      files: [file],
    }

    setSaveStatus('saving')

    try {
      if (
        isAppleMobileSafari() &&
        navigator.share &&
        (!navigator.canShare || navigator.canShare(shareData))
      ) {
        await navigator.share(shareData)
        setSaveStatus('shared')
        return
      }

      const a = document.createElement('a')
      a.href = videoUrl
      a.download = fileName
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setSaveStatus('downloaded')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setSaveStatus('idle')
        return
      }

      if (isAppleMobileSafari()) {
        window.open(videoUrl, '_blank', 'noopener,noreferrer')
        setSaveStatus('downloaded')
        return
      }

      console.error('[Recorder] save failed', err, blob.type)
      setSaveStatus('failed')
    }
  }

  const resetRecording = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl)
    setVideoUrl(null)
    videoBlobRef.current = null
    setSaveStatus('idle')
    setRecorderState('idle')
    chunksRef.current = []
  }

  return {
    recorderState,
    videoUrl,
    saveStatus,
    isSupported,
    startRecording,
    stopRecording,
    saveVideo,
    resetRecording,
  }
}
