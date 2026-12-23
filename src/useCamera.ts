import { useCallback, useEffect, useRef, useState } from 'react'

/** Live back camera for a <video>. `state` is 'off' when there is none or it was not allowed. */
export function useCamera() {
  const video = useRef<HTMLVideoElement>(null)
  const track = useRef<MediaStreamTrack | null>(null)
  const [state, setState] = useState<'starting' | 'on' | 'off'>('starting')
  const [hasTorch, setHasTorch] = useState(false)
  const [torch, setTorch] = useState(false)

  useEffect(() => {
    let live = true
    let stream: MediaStream | null = null
    const stop = () => stream?.getTracks().forEach((x) => x.stop())
    const start = async () => {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
      if (!live || !video.current) return stop()
      track.current = stream.getVideoTracks()[0]
      track.current.addEventListener('ended', () => live && setState('off'))
      video.current.srcObject = stream
      await video.current.play()
      if (!live) return
      setHasTorch('torch' in (track.current.getCapabilities?.() ?? {}))
      setState('on')
    }
    // mediaDevices is missing on plain http pages
    start().catch(() => {
      stop()
      if (live) setState('off')
    })
    return () => {
      live = false
      stop()
    }
  }, [])

  const capture = useCallback((maxSide = 640): string | null => {
    const v = video.current
    if (!v?.videoWidth) return null
    const scale = Math.min(1, maxSide / Math.max(v.videoWidth, v.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(v.videoWidth * scale)
    canvas.height = Math.round(v.videoHeight * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.75)
  }, [])

  const toggleTorch = useCallback(async () => {
    try {
      // `torch` is not in the TypeScript DOM types yet
      await track.current?.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] })
      setTorch(!torch)
    } catch {
      setHasTorch(false)
    }
  }, [torch])

  return { video, state, capture, hasTorch, torch, toggleTorch }
}
