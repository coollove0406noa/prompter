'use client'
import { useRef, useState, useCallback, useEffect } from 'react'

export function useAutoScroll(containerRef: React.RefObject<HTMLDivElement>) {
  const [isScrolling, setIsScrolling] = useState(false)
  const [speed, setSpeed] = useState(30)
  const animFrameRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number | null>(null)
  const speedRef = useRef(speed)
  const scrollRemainderRef = useRef(0)

  useEffect(() => {
    speedRef.current = speed
  }, [speed])

  const tick = useCallback(
    (now: number) => {
      if (!containerRef.current) return
      if (lastTimeRef.current !== null) {
        const delta = (now - lastTimeRef.current) / 1000
        const el = containerRef.current
        const pixels = Math.max(0, speedRef.current) * delta + scrollRemainderRef.current
        const wholePixels = Math.floor(pixels)
        scrollRemainderRef.current = pixels - wholePixels

        if (wholePixels > 0) {
          el.scrollTop += wholePixels
        }

        if (el.scrollTop >= el.scrollHeight - el.clientHeight) {
          setIsScrolling(false)
          lastTimeRef.current = null
          scrollRemainderRef.current = 0
          return
        }
      }
      lastTimeRef.current = now
      animFrameRef.current = requestAnimationFrame(tick)
    },
    [containerRef],
  )

  useEffect(() => {
    if (isScrolling) {
      lastTimeRef.current = null
      animFrameRef.current = requestAnimationFrame(tick)
    } else {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = null
      }
      lastTimeRef.current = null
      scrollRemainderRef.current = 0
    }
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current)
      }
    }
  }, [isScrolling, tick])

  const startScroll = useCallback(() => setIsScrolling(true), [])
  const stopScroll = useCallback(() => setIsScrolling(false), [])
  const resetScroll = useCallback(() => {
    setIsScrolling(false)
    scrollRemainderRef.current = 0
    if (containerRef.current) containerRef.current.scrollTop = 0
  }, [containerRef])

  return { isScrolling, speed, setSpeed, startScroll, stopScroll, resetScroll }
}
