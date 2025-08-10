"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import VideoPlayerWrapper from "@/components/VideoPlayerWrapper"
import DynamicQualityIndicator from "@/components/DynamicQualityIndicator"
import EnhancedComments from "@/components/EnhancedComments"
import LikeButton from "@/components/LikeButton"
import Breadcrumb from "@/components/Breadcrumb"
import SubscriptionButton from "@/components/SubscriptionButton"

interface Video {
  id: string
  title: string
  description?: string
  duration: number
  viewCount: number
  tags?: string
  hlsUrl: string
  posterUrl: string
  user: {
    id: string
    name: string | null
    email: string
  }
  likeCount: number
  commentCount: number
  createdAt: string
}

export default function WatchPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const videoId = params.id as string
  const [video, setVideo] = useState<Video | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [hasTrackedView, setHasTrackedView] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)

  useEffect(() => {
    if (videoId) {
      fetchVideo()
    }
  }, [videoId])

  // Track view when video starts playing
  const trackView = async () => {
    if (hasTrackedView || !video) return
    
    try {
      const response = await fetch(`/api/videos/${video.id}/view`, {
        method: "POST"
      })
      
      if (response.ok) {
        const data = await response.json()
        setVideo(prev => prev ? { ...prev, viewCount: data.viewCount } : null)
        setHasTrackedView(true)
      }
    } catch (error) {
      console.error("Failed to track view:", error)
    }
  }

  const fetchVideo = async () => {
    try {
      const response = await fetch(`/api/videos/${videoId}`)
      
      if (!response.ok) {
        if (response.status === 404) {
          setError("Video not found")
        } else {
          setError("Failed to load video")
        }
        return
      }
      
      const videoData = await response.json()
      setVideo(videoData)
    } catch (err) {
      setError("Failed to load video")
      console.error("Error fetching video:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    })
  }

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleDeleteVideo = async () => {
    if (!video || !session) return

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/videos/${video.id}/delete`, {
        method: "DELETE"
      })

      if (response.ok) {
        router.push("/")
      } else {
        const errorData = await response.json()
        setError(errorData.error || "Failed to delete video")
      }
    } catch (err) {
      setError("Failed to delete video")
    } finally {
      setIsDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  const canDeleteVideo = session && video && (
    session.user.id === video.user.id || session.user.role === "ADMIN"
  )

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="text-gray-500">Loading video...</div>
      </div>
    )
  }

  if (error || !video) {
    return (
      <div className="text-center py-16">
        <div className="text-gray-400 text-6xl mb-4">❌</div>
        <h2 className="text-2xl font-semibold text-gray-700 mb-2">
          {error || "Video not found"}
        </h2>
        <p className="text-gray-500">
          The video you're looking for might have been removed or is unavailable.
        </p>
      </div>
    )
  }

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: video.title }
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <Breadcrumb items={breadcrumbItems} />
      
      {/* Video Player */}
      <div className="aspect-video w-full bg-black rounded-lg overflow-hidden">
        <VideoPlayerWrapper
          src={video.hlsUrl}
          poster={video.posterUrl}
          className="w-full h-full"
          chapters={[
            { id: '1', title: 'Introduction', startTime: 0, endTime: Math.max(60, video.duration * 0.2) },
            { id: '2', title: 'Main Content', startTime: Math.max(60, video.duration * 0.2), endTime: video.duration * 0.8 },
            { id: '3', title: 'Conclusion', startTime: video.duration * 0.8, endTime: video.duration }
          ].filter(chapter => chapter.endTime > chapter.startTime)}
          onPlay={trackView}
          onTimeUpdate={setCurrentTime}
        />
      </div>

      {/* Quality Indicator */}
      <DynamicQualityIndicator
        metrics={{
          viewCount: video.viewCount || 0,
          duration: video.duration,
          likeCount: video.likeCount,
          commentCount: video.commentCount,
          uploadDate: new Date(video.createdAt),
          tags: video.tags,
          isVerified: false
        }}
        compact={false}
        className="mb-6"
      />

      {/* Video Info */}
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
            {video.title}
          </h1>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-4 text-gray-600">
                <span>👤 {video.user.name || video.user.email}</span>
                <span>👁️ {(video.viewCount || 0).toLocaleString()} views</span>
                <span>⏱️ {formatDuration(video.duration)}</span>
                <span>📅 {formatDate(video.createdAt)}</span>
              </div>
              
              {video.tags && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Tags:</span>
                  {video.tags.split(',').map((tag, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full"
                    >
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              )}
              
              <SubscriptionButton
                userId={video.user.id}
                className="mt-2"
              />
            </div>
            
            <div className="flex items-center gap-4">
              <LikeButton
                videoId={video.id}
                initialCount={video.likeCount}
              />
              {canDeleteVideo && (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                >
                  🗑️ Delete Video
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        {video.description && (
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
            <p className="text-gray-700 whitespace-pre-wrap">
              {video.description}
            </p>
          </div>
        )}

        {/* Enhanced Comments */}
        <div className="bg-white rounded-lg border p-6">
          <EnhancedComments 
            videoId={video.id}
            currentVideoTime={currentTime}
            videoDuration={video.duration}
          />
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Delete Video
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete "{video.title}"? This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteVideo}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}