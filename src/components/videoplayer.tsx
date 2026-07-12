// components/VideoPlayer.jsx
import React, { useRef, useEffect, useState } from "react"
import { Loader2 } from "lucide-react"

function VideoPlayer({
  videoUrl,
  isPlaying,
  currentTime,
  onPlay,
  onPause,
  onSeek,
  onTimeUpdate,
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [buffering, setBuffering] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [isSeeking, setIsSeeking] = useState(false)

  // Handle video element events
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleCanPlay = () => {
      setLoading(false)
      setIsReady(true)
      setError(null)
    }

    const handleError = (e) => {
      const error = video.error
      let message = "Failed to load video"

      switch (error?.code) {
        case 1:
          message = "Video loading aborted"
          break
        case 2:
          message = "Network error - check your connection"
          break
        case 3:
          message = "Video decoding failed"
          break
        case 4:
          message = "Video format not supported"
          break
        default:
          message = error?.message || "Unknown error"
      }

      setError(message)
      setLoading(false)
      console.error("Video error:", error)
    }

    const handleWaiting = () => setBuffering(true)
    const handlePlaying = () => setBuffering(false)

    video.addEventListener("canplay", handleCanPlay)
    video.addEventListener("canplaythrough", handleCanPlay)
    video.addEventListener("error", handleError)
    video.addEventListener("waiting", handleWaiting)
    video.addEventListener("playing", handlePlaying)

    // Preload metadata
    video.preload = "metadata"
    video.load()

    return () => {
      video.removeEventListener("canplay", handleCanPlay)
      video.removeEventListener("canplaythrough", handleCanPlay)
      video.removeEventListener("error", handleError)
      video.removeEventListener("waiting", handleWaiting)
      video.removeEventListener("playing", handlePlaying)
    }
  }, [videoUrl])

  // Sync play/pause from WebSocket
  useEffect(() => {
    const video = videoRef.current
    if (!video || !isReady) return

    if (isPlaying && video.paused) {
      video.play().catch((err) => {
        console.error("Play failed:", err)
        setError("Unable to play video")
      })
    } else if (!isPlaying && !video.paused) {
      video.pause()
    }
  }, [isPlaying, isReady])

  // Sync seek from WebSocket
  useEffect(() => {
    const video = videoRef.current
    if (!video || !isReady || !currentTime) return

    const timeDiff = Math.abs(video.currentTime - currentTime)
    if (timeDiff > 0.5) {
      video.currentTime = currentTime
    }
  }, [currentTime, isReady])

  const handlePlay = () => {
    onPlay?.()
  }

  const handlePause = () => {
    if (videoRef.current?.seeking) return
    onPause?.()
  }

  const handleSeeked = () => {
    const video = videoRef.current
    if (video) {
      setIsSeeking(false)
      onSeek?.(video.currentTime)
    }
  }

  const handleSeeking = () => {
    setIsSeeking(true)
  }

  const handleTimeUpdate = () => {
    const video = videoRef.current
    if (video) {
      onTimeUpdate?.(video.currentTime)
    }
  }

  const handleRetry = () => {
    const video = videoRef.current
    if (video) {
      setLoading(true)
      setError(null)
      video.load()
    }
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-md border border-neutral-800 bg-black">
      {loading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black/80">
          <Loader2 className="h-12 w-12 animate-spin text-white" />
          <span className="text-sm text-neutral-400">Loading video...</span>
        </div>
      )}

      {buffering && !loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
          <Loader2 className="h-8 w-8 animate-spin text-white" />
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black/90 p-6">
          <div className="text-5xl">⚠️</div>
          <h3 className="text-lg font-semibold text-white">Video Error</h3>
          <p className="max-w-md text-center text-sm text-neutral-400">
            {error}
          </p>
          <button
            onClick={handleRetry}
            className="rounded-full bg-white px-6 py-2 font-medium text-black transition hover:bg-neutral-200"
          >
            Retry
          </button>
        </div>
      )}

      <video
        ref={videoRef}
        src={videoUrl}
        className="h-full w-full object-contain"
        controls
        onPlay={handlePlay}
        onPause={handlePause}
        onSeeked={handleSeeked}
        onSeeking={handleSeeking}
        onTimeUpdate={handleTimeUpdate}
        onClick={(e) => {
          // Don't toggle if clicking controls
          if (e.target === e.currentTarget) {
            const video = videoRef.current
            if (video?.paused) {
              video.play()
            } else {
              video?.pause()
            }
          }
        }}
        style={{ display: error ? "none" : "block" }}
      />
    </div>
  )
}

export default VideoPlayer
