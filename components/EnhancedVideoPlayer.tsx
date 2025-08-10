"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import Hls from "hls.js"
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2,
  VolumeX,
  Maximize,
  Settings,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'

interface Chapter {
  id: string;
  title: string;
  startTime: number;
  endTime: number;
}

interface VideoPlayerProps {
  src: string
  poster?: string
  className?: string
  chapters?: Chapter[]
  onPlay?: () => void
  onTimeUpdate?: (currentTime: number) => void
}

export default function EnhancedVideoPlayer({ 
  src, 
  poster, 
  className, 
  chapters = [], 
  onPlay,
  onTimeUpdate 
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [showControls, setShowControls] = useState(true)
  const [buffered, setBuffered] = useState(0)
  const [showThumbnail, setShowThumbnail] = useState(false)
  const [thumbnailPosition, setThumbnailPosition] = useState(0)
  const [thumbnailTime, setThumbnailTime] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [frameStepMode, setFrameStepMode] = useState(false)
  const [showSpeedMenu, setShowSpeedMenu] = useState(false)
  const [controlsTimeout, setControlsTimeout] = useState<NodeJS.Timeout | null>(null)

  const formatTime = useCallback((seconds: number): string => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }, [])

  const getCurrentChapter = useCallback(() => {
    return chapters.find(
      chapter => currentTime >= chapter.startTime && currentTime < chapter.endTime
    )
  }, [chapters, currentTime])

  const handleMouseMove = useCallback(() => {
    setShowControls(true)
    if (controlsTimeout) clearTimeout(controlsTimeout)
    const timeout = setTimeout(() => setShowControls(false), 3000)
    setControlsTimeout(timeout)
  }, [controlsTimeout])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    setIsLoading(true)
    setError(null)

    const handleLoadedMetadata = () => {
      setDuration(video.duration)
      setIsLoading(false)
    }

    const handleTimeUpdate = () => {
      if (!isDragging) {
        const time = video.currentTime
        setCurrentTime(time)
        onTimeUpdate?.(time)
      }
      
      // Update buffered
      if (video.buffered.length > 0) {
        const bufferedEnd = video.buffered.end(video.buffered.length - 1)
        setBuffered((bufferedEnd / video.duration) * 100)
      }
    }

    const handlePlay = () => {
      setIsPlaying(true)
      onPlay?.()
    }

    const handlePause = () => {
      setIsPlaying(false)
    }

    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('play', handlePlay)
    video.addEventListener('pause', handlePause)

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: false,
        lowLatencyMode: true,
        backBufferLength: 90
      })

      hlsRef.current = hls
      hls.loadSource(src)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false)
      })

      hls.on(Hls.Events.ERROR, (_, data) => {
        console.error("HLS Error:", data)
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              setError("Network error occurred")
              hls.startLoad()
              break
            case Hls.ErrorTypes.MEDIA_ERROR:
              setError("Media error occurred")
              hls.recoverMediaError()
              break
            default:
              setError("Fatal error occurred")
              break
          }
        }
      })
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src
      video.addEventListener("error", () => {
        setError("Video loading failed")
      })
    } else {
      setError("HLS is not supported in this browser")
      setIsLoading(false)
    }

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('play', handlePlay)
      video.removeEventListener('pause', handlePause)
      
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
      
      if (controlsTimeout) clearTimeout(controlsTimeout)
    }
  }, [src, isDragging, onPlay, onTimeUpdate, controlsTimeout])

  const handlePlayPause = async () => {
    const video = videoRef.current
    if (!video) return

    try {
      if (isPlaying) {
        video.pause()
      } else {
        await video.play()
      }
    } catch (error) {
      console.error('Video play error:', error)
    }
  }

  const handleSeek = (time: number) => {
    const video = videoRef.current
    if (!video) return

    video.currentTime = Math.max(0, Math.min(duration, time))
    setCurrentTime(video.currentTime)
  }

  const handleProgressBarMouseMove = useCallback((e: React.MouseEvent) => {
    if (!progressBarRef.current) return
    
    const rect = progressBarRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100))
    const time = (percentage / 100) * duration
    
    setThumbnailPosition(percentage)
    setThumbnailTime(time)
    setShowThumbnail(true)
  }, [duration])

  const handleProgressBarClick = useCallback((e: React.MouseEvent) => {
    if (!progressBarRef.current) return
    
    const rect = progressBarRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = (x / rect.width) * 100
    const time = (percentage / 100) * duration
    
    handleSeek(time)
  }, [duration])

  const frameStep = (direction: 'forward' | 'backward') => {
    const frameTime = 1 / 30
    const newTime = direction === 'forward' 
      ? currentTime + frameTime 
      : currentTime - frameTime
    handleSeek(newTime)
  }

  const skipTime = (seconds: number) => {
    handleSeek(currentTime + seconds)
  }

  const changePlaybackRate = (rate: number) => {
    const video = videoRef.current
    if (!video) return
    
    video.playbackRate = rate
    setPlaybackRate(rate)
    setShowSpeedMenu(false)
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    
    if (isMuted) {
      video.volume = volume
      setIsMuted(false)
    } else {
      video.volume = 0
      setIsMuted(true)
    }
  }

  const currentChapter = getCurrentChapter()
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0
  const speedOptions = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]

  if (error) {
    return (
      <div className={clsx("bg-gray-900 flex items-center justify-center rounded-lg", className)}>
        <div className="text-white text-center p-8">
          <div className="text-red-400 text-4xl mb-4">⚠️</div>
          <p className="text-red-400 mb-2 font-medium">Video Error</p>
          <p className="text-sm text-gray-300">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div 
      className={clsx("relative bg-black rounded-lg overflow-hidden group", className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setShowControls(false)}
    >
      {isLoading && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 flex items-center justify-center bg-gray-900 z-20"
        >
          <div className="text-white flex items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Loading video...</span>
          </div>
        </motion.div>
      )}

      <video
        ref={videoRef}
        className="w-full h-full"
        playsInline
        poster={poster}
        preload="metadata"
        onClick={handlePlayPause}
      />

      {/* Current Chapter Indicator */}
      {currentChapter && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="absolute top-4 left-4 bg-black bg-opacity-75 text-white px-3 py-1 rounded-lg text-sm"
        >
          {currentChapter.title}
        </motion.div>
      )}

      {/* Enhanced Controls */}
      <AnimatePresence>
        {showControls && !isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/80 to-transparent p-4"
          >
            {/* Progress Bar */}
            <div className="mb-4">
              <div 
                ref={progressBarRef}
                className="relative h-2 bg-gray-700 rounded-full cursor-pointer group/progress"
                onMouseMove={handleProgressBarMouseMove}
                onMouseLeave={() => setShowThumbnail(false)}
                onClick={handleProgressBarClick}
                onMouseDown={() => setIsDragging(true)}
                onMouseUp={() => setIsDragging(false)}
              >
                {/* Buffered Bar */}
                <div 
                  className="absolute h-full bg-gray-600 rounded-full transition-all"
                  style={{ width: `${buffered}%` }}
                />
                
                {/* Progress Bar */}
                <motion.div 
                  className="absolute h-full bg-red-500 rounded-full"
                  style={{ width: `${progress}%` }}
                />
                
                {/* Chapter Markers */}
                {chapters.map((chapter) => {
                  const chapterStart = (chapter.startTime / duration) * 100
                  return (
                    <div
                      key={chapter.id}
                      className="absolute top-0 w-0.5 h-full bg-white opacity-60 hover:opacity-100"
                      style={{ left: `${chapterStart}%` }}
                      title={chapter.title}
                    />
                  )
                })}
                
                {/* Progress Handle */}
                <motion.div
                  className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-red-500 rounded-full shadow-lg opacity-0 group-hover/progress:opacity-100 transition-opacity"
                  style={{ left: `${progress}%` }}
                  whileHover={{ scale: 1.2 }}
                />
                
                {/* Thumbnail Preview */}
                <AnimatePresence>
                  {showThumbnail && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="absolute bottom-full mb-2 bg-gray-900 rounded-lg p-2 shadow-xl pointer-events-none z-30"
                      style={{ 
                        left: `${thumbnailPosition}%`,
                        transform: 'translateX(-50%)'
                      }}
                    >
                      <div className="w-32 h-20 bg-gray-700 rounded flex items-center justify-center mb-1">
                        <Clock className="w-8 h-8 text-gray-500" />
                      </div>
                      <div className="text-white text-xs text-center font-medium">
                        {formatTime(thumbnailTime)}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Control Buttons */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {frameStepMode ? (
                  <>
                    <button
                      onClick={() => frameStep('backward')}
                      className="text-white hover:text-red-400 transition-colors p-2 rounded"
                      title="Previous Frame"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    
                    <button
                      onClick={handlePlayPause}
                      className="text-white hover:text-red-400 transition-colors p-3 bg-red-600 rounded-full"
                    >
                      {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                    </button>
                    
                    <button
                      onClick={() => frameStep('forward')}
                      className="text-white hover:text-red-400 transition-colors p-2 rounded"
                      title="Next Frame"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => skipTime(-10)}
                      className="text-white hover:text-red-400 transition-colors p-2 rounded"
                      title="Rewind 10s"
                    >
                      <SkipBack className="w-5 h-5" />
                    </button>
                    
                    <button
                      onClick={handlePlayPause}
                      className="text-white hover:text-red-400 transition-colors p-3 bg-red-600 rounded-full"
                    >
                      {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                    </button>
                    
                    <button
                      onClick={() => skipTime(10)}
                      className="text-white hover:text-red-400 transition-colors p-2 rounded"
                      title="Forward 10s"
                    >
                      <SkipForward className="w-5 h-5" />
                    </button>
                  </>
                )}
                
                <button
                  onClick={() => setFrameStepMode(!frameStepMode)}
                  className={clsx(
                    'text-white p-2 rounded transition-colors text-xs font-medium px-3',
                    frameStepMode ? 'bg-red-600' : 'hover:bg-gray-700'
                  )}
                >
                  Frame
                </button>
              </div>

              <div className="flex items-center space-x-2 text-white text-sm">
                <span>{formatTime(currentTime)}</span>
                <span>/</span>
                <span>{formatTime(duration)}</span>
              </div>

              <div className="flex items-center space-x-2">
                <div className="relative">
                  <button
                    onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                    className="text-white hover:text-red-400 transition-colors p-2 flex items-center rounded"
                  >
                    <Clock className="w-5 h-5 mr-1" />
                    <span className="text-sm">{playbackRate}x</span>
                  </button>
                  
                  <AnimatePresence>
                    {showSpeedMenu && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="absolute bottom-full mb-2 bg-gray-900 rounded-lg shadow-xl overflow-hidden z-40"
                      >
                        {speedOptions.map((speed) => (
                          <button
                            key={speed}
                            onClick={() => changePlaybackRate(speed)}
                            className={clsx(
                              'block w-full px-4 py-2 text-left text-sm hover:bg-gray-700 transition-colors',
                              playbackRate === speed ? 'text-red-400 bg-gray-800' : 'text-white'
                            )}
                          >
                            {speed}x
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                
                <button
                  onClick={toggleMute}
                  className="text-white hover:text-red-400 transition-colors p-2 rounded"
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                
                <button className="text-white hover:text-red-400 transition-colors p-2 rounded">
                  <Settings className="w-5 h-5" />
                </button>
                
                <button className="text-white hover:text-red-400 transition-colors p-2 rounded">
                  <Maximize className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  )
}