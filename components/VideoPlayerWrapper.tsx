"use client"

import { useState, useRef, useEffect } from "react"
import VideoPlayer from "./VideoPlayer"
import { motion } from 'framer-motion'
import { Clock, ChevronLeft, ChevronRight } from 'lucide-react'
import clsx from 'clsx'

interface Chapter {
  id: string;
  title: string;
  startTime: number;
  endTime: number;
}

interface VideoPlayerWrapperProps {
  src: string
  poster?: string
  className?: string
  chapters?: Chapter[]
  onPlay?: () => void
  onTimeUpdate?: (currentTime: number) => void
}

export default function VideoPlayerWrapper({ 
  src, 
  poster, 
  className, 
  chapters = [], 
  onPlay,
  onTimeUpdate 
}: VideoPlayerWrapperProps) {
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [showEnhancements, setShowEnhancements] = useState(false)
  const videoContainerRef = useRef<HTMLDivElement>(null)

  const getCurrentChapter = () => {
    return chapters.find(
      chapter => currentTime >= chapter.startTime && currentTime < chapter.endTime
    )
  }

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Listen for video events from the underlying video element
  useEffect(() => {
    const container = videoContainerRef.current
    if (!container) return

    const video = container.querySelector('video')
    if (!video) return

    const handleTimeUpdate = () => {
      const time = video.currentTime
      setCurrentTime(time)
      onTimeUpdate?.(time)
    }

    const handleLoadedMetadata = () => {
      setDuration(video.duration)
    }

    const handlePlay = () => {
      onPlay?.()
    }

    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('play', handlePlay)

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('play', handlePlay)
    }
  }, [onPlay, onTimeUpdate])

  const skipToTime = (time: number) => {
    const container = videoContainerRef.current
    if (!container) return

    const video = container.querySelector('video') as HTMLVideoElement
    if (video) {
      video.currentTime = Math.max(0, Math.min(duration, time))
    }
  }

  const frameStep = (direction: 'forward' | 'backward') => {
    const frameTime = 1 / 30
    const newTime = direction === 'forward' 
      ? currentTime + frameTime 
      : currentTime - frameTime
    skipToTime(newTime)
  }

  const currentChapter = getCurrentChapter()

  return (
    <div 
      ref={videoContainerRef}
      className={clsx("relative group", className)}
      onMouseEnter={() => setShowEnhancements(true)}
      onMouseLeave={() => setShowEnhancements(false)}
    >
      {/* Original Working Video Player */}
      <VideoPlayer
        src={src}
        poster={poster}
        className="w-full h-full"
        onPlay={onPlay}
      />

      {/* Chapter Indicator Overlay */}
      {currentChapter && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-4 left-4 bg-black bg-opacity-75 text-white px-3 py-1 rounded-lg text-sm pointer-events-none"
        >
          📖 {currentChapter.title}
        </motion.div>
      )}

      {/* Enhanced Controls Overlay */}
      {showEnhancements && duration > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute bottom-20 left-4 right-4 pointer-events-none"
        >
          <div className="flex justify-between items-center text-white text-sm bg-black bg-opacity-50 rounded px-3 py-2">
            <div className="flex items-center space-x-4 pointer-events-auto">
              <button
                onClick={() => frameStep('backward')}
                className="text-white hover:text-yellow-400 transition-colors p-1 rounded"
                title="Previous Frame"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              
              <button
                onClick={() => frameStep('forward')}
                className="text-white hover:text-yellow-400 transition-colors p-1 rounded"
                title="Next Frame"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              
              <button
                onClick={() => skipToTime(currentTime - 10)}
                className="text-xs bg-white bg-opacity-20 px-2 py-1 rounded hover:bg-opacity-30 transition-colors"
                title="Skip back 10s"
              >
                -10s
              </button>
              
              <button
                onClick={() => skipToTime(currentTime + 10)}
                className="text-xs bg-white bg-opacity-20 px-2 py-1 rounded hover:bg-opacity-30 transition-colors"
                title="Skip forward 10s"
              >
                +10s
              </button>
            </div>
            
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4" />
              <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Chapter Quick Navigation */}
      {chapters.length > 0 && showEnhancements && (
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          className="absolute top-4 right-4 space-y-1"
        >
          {chapters.map((chapter, index) => (
            <button
              key={chapter.id}
              onClick={() => skipToTime(chapter.startTime)}
              className={clsx(
                "block w-full text-left px-3 py-1 text-xs rounded transition-colors pointer-events-auto",
                currentChapter?.id === chapter.id
                  ? "bg-blue-600 text-white"
                  : "bg-black bg-opacity-50 text-white hover:bg-blue-600"
              )}
              title={`Jump to: ${chapter.title}`}
            >
              {index + 1}. {chapter.title}
            </button>
          ))}
        </motion.div>
      )}
    </div>
  )
}