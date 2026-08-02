// components/VideoPlayer.tsx
import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react"
import { Loader2 } from "lucide-react"

export interface RemoteVideoUpdate {
  isPlaying?: boolean
  currentTime?: number
}

export interface VideoPlayerHandle {
  applyRemoteUpdate(update: RemoteVideoUpdate): void
}

interface VideoPlayerProps {
  videoUrl: string
  onPlay?: () => void
  onPause?: () => void
  onSeek?: (time: number) => void
  onInteraction?: () => void
  ref?: React.Ref<VideoPlayerHandle>
}

// Only correct the playhead when a remote position differs by more than this.
const SEEK_THRESHOLD = 0.25

function VideoPlayer({
  videoUrl,
  onPlay,
  onPause,
  onSeek,
  onInteraction,
  ref,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState<string | null>(null)

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-md border border-neutral-800 bg-black">

      <video
        ref={videoRef}
        src={videoUrl}
        preload="metadata"
        className="h-full w-full object-contain"
        onPlay={handlePlay}
        controls
        onPause={handlePause}
        onSeeked={handleSeeked}
        onClick={handleVideoClick}
        style={{ display: error ? "none" : "block" }}
      >
      </video>
    </div>
  )
}

export default VideoPlayer
