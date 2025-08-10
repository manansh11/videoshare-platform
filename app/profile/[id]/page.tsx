"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import SubscriptionButton from "@/components/SubscriptionButton"

interface User {
  id: string
  name: string | null
  email: string
  createdAt: string
}

interface Video {
  id: string
  title: string
  description?: string
  duration: number
  viewCount: number
  tags?: string
  posterUrl: string
  likeCount: number
  commentCount: number
  createdAt: string
}

export default function ProfilePage() {
  const params = useParams()
  const userId = params.id as string
  const [user, setUser] = useState<User | null>(null)
  const [videos, setVideos] = useState<Video[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (userId) {
      fetchUserProfile()
    }
  }, [userId])

  const fetchUserProfile = async () => {
    try {
      const [userResponse, videosResponse] = await Promise.all([
        fetch(`/api/users/${userId}`),
        fetch(`/api/users/${userId}/videos`)
      ])

      if (!userResponse.ok || !videosResponse.ok) {
        throw new Error("Failed to fetch user profile")
      }

      const userData = await userResponse.json()
      const videosData = await videosResponse.json()

      setUser(userData)
      setVideos(videosData.videos)
    } catch (err) {
      setError("Failed to load profile")
      console.error("Profile fetch error:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    })
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="text-gray-500">Loading profile...</div>
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="text-center py-16">
        <div className="text-gray-400 text-6xl mb-4">👤</div>
        <h2 className="text-2xl font-semibold text-gray-700 mb-2">
          Profile not found
        </h2>
        <p className="text-gray-500">
          The user you're looking for doesn't exist or has been removed.
        </p>
      </div>
    )
  }

  const totalLikes = videos.reduce((sum, video) => sum + video.likeCount, 0)
  const totalComments = videos.reduce((sum, video) => sum + video.commentCount, 0)
  const totalViews = videos.reduce((sum, video) => sum + video.viewCount, 0)

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Profile Header */}
      <div className="bg-white rounded-lg shadow-sm border p-8">
        <div className="flex items-start gap-6">
          <div className="flex-shrink-0">
            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center text-3xl">
              👤
            </div>
          </div>
          
          <div className="flex-grow">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {user.name || user.email.split('@')[0]}
            </h1>
            <div className="flex items-center justify-between mb-4">
              <p className="text-gray-600">
                Member since {formatDate(user.createdAt)}
              </p>
              <SubscriptionButton
                userId={user.id}
              />
            </div>
            
            <div className="grid grid-cols-4 gap-6 text-center">
              <div>
                <div className="text-2xl font-bold text-gray-900">{videos.length}</div>
                <div className="text-sm text-gray-600">Videos</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-500">{totalViews.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Total Views</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-red-500">{totalLikes}</div>
                <div className="text-sm text-gray-600">Total Likes</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-500">{totalComments}</div>
                <div className="text-sm text-gray-600">Total Comments</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Videos Section */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Videos ({videos.length})
        </h2>
        
        {videos.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-gray-400 text-6xl mb-4">📹</div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No videos yet
            </h3>
            <p className="text-gray-500">
              This creator hasn't uploaded any videos yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {videos.map((video) => (
              <Link key={video.id} href={`/watch/${video.id}`}>
                <div className="group cursor-pointer bg-white rounded-lg shadow-sm border hover:shadow-md transition-all duration-200">
                  <div className="relative aspect-video bg-gray-200 rounded-t-lg overflow-hidden">
                    <img
                      src={video.posterUrl}
                      alt={video.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <div className="absolute bottom-2 right-2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
                      {formatDuration(video.duration)}
                    </div>
                  </div>
                  
                  <div className="p-4 space-y-2">
                    <h3 className="font-semibold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {video.title}
                    </h3>
                    
                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <span className="text-green-500">👁️</span>
                          {(video.viewCount || 0).toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="text-red-500">❤️</span>
                          {video.likeCount}
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="text-blue-500">💬</span>
                          {video.commentCount}
                        </span>
                      </div>
                      <span className="text-xs">
                        {formatDate(video.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}