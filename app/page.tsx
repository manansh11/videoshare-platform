"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import DynamicQualityIndicator from "../components/DynamicQualityIndicator"

interface Video {
  id: string
  title: string
  description?: string
  duration: number
  viewCount: number
  tags?: string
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

export default function HomePage() {
  const [videos, setVideos] = useState<Video[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearching, setIsSearching] = useState(false)

  useEffect(() => {
    fetchVideos(1)
  }, [])

  const fetchVideos = async (pageNum: number, query?: string) => {
    try {
      const searchParam = query ? `&search=${encodeURIComponent(query)}` : ""
      const response = await fetch(`/api/videos?page=${pageNum}${searchParam}`)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch: ${response.status}`)
      }
      
      const data = await response.json()
      
      if (data.videos) {
        if (pageNum === 1) {
          setVideos(data.videos || [])
        } else {
          setVideos(prev => [...(prev || []), ...(data.videos || [])])
        }
        
        setHasMore(data.pagination?.hasMore || false)
        setPage(pageNum)
      } else {
        setVideos([])
        setHasMore(false)
      }
    } catch (error) {
      console.error("Failed to fetch videos:", error)
      setVideos([])
      setHasMore(false)
    } finally {
      setIsLoading(false)
      setIsSearching(false)
    }
  }

  const handleSearch = async (query: string) => {
    setSearchQuery(query)
    setIsSearching(true)
    setIsLoading(true)
    await fetchVideos(1, query)
  }

  const loadMore = () => {
    if (hasMore && !isLoading) {
      fetchVideos(page + 1, searchQuery)
    }
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    })
  }

  if (isLoading && videos.length === 0) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="text-gray-500">Loading videos...</div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Welcome to VideoShare
        </h1>
        <p className="text-xl text-gray-600 mb-6">
          Discover and share amazing videos
        </p>
        
        {/* Search Bar */}
        <div className="max-w-2xl mx-auto">
          <div className="relative">
            <input
              type="text"
              placeholder="Search videos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleSearch(searchQuery)
                }
              }}
              className="w-full px-4 py-3 pl-12 pr-20 text-lg border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <button
              onClick={() => handleSearch(searchQuery)}
              disabled={isSearching}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              <div className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full text-sm font-medium transition-colors disabled:opacity-50">
                {isSearching ? "Searching..." : "Search"}
              </div>
            </button>
          </div>
          {searchQuery && (
            <div className="mt-2 text-sm text-gray-500">
              {!isSearching && (
                <>
                  {(videos && videos.length > 0) ? `Found ${videos.length} videos` : "No videos found"}
                  <button
                    onClick={() => {
                      setSearchQuery("")
                      fetchVideos(1)
                    }}
                    className="ml-2 text-blue-600 hover:text-blue-700"
                  >
                    Clear search
                  </button>
                </>
              )}
              {isSearching && "Searching..."}
            </div>
          )}
        </div>
      </div>

      {!videos || videos.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-gray-400 text-6xl mb-4">📹</div>
          <h2 className="text-2xl font-semibold text-gray-700 mb-2">
            No videos yet
          </h2>
          <p className="text-gray-500 mb-6">
            Be the first to upload a video to get started!
          </p>
          <Link
            href="/upload"
            className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            <span>📹</span>
            Upload Video
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {videos.map((video) => (
              <div key={video.id} className="group cursor-pointer bg-white rounded-lg shadow-sm border hover:shadow-md transition-all duration-200">
                <Link href={`/watch/${video.id}`}>
                  <div className="relative aspect-video bg-gray-200 rounded-t-lg overflow-hidden">
                    <img
                      src={video.posterUrl}
                      alt={video.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <div className="absolute bottom-2 right-2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
                      {formatDuration(video.duration)}
                    </div>
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-200" />
                  </div>
                </Link>
                
                <div className="p-4 space-y-2">
                  <Link href={`/watch/${video.id}`}>
                    <h3 className="font-semibold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {video.title}
                    </h3>
                  </Link>
                  
                  <div className="flex items-center justify-between">
                    <Link 
                      href={`/profile/${video.user.id}`}
                      className="text-sm text-gray-600 hover:text-gray-800 transition-colors"
                    >
                      👤 {video.user.name || video.user.email.split('@')[0]}
                    </Link>
                    <span className="text-xs text-gray-500">
                      {formatDate(video.createdAt)}
                    </span>
                  </div>
                  
                  <DynamicQualityIndicator
                    metrics={{
                      viewCount: video.viewCount || 0,
                      duration: video.duration,
                      likeCount: video.likeCount,
                      commentCount: video.commentCount,
                      uploadDate: new Date(video.createdAt),
                      tags: video.tags,
                      isVerified: false // Can be expanded based on user verification
                    }}
                    compact={true}
                  />
                </div>
              </div>
            ))}
          </div>

          {hasMore && (
            <div className="text-center">
              <button
                onClick={loadMore}
                disabled={isLoading}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                {isLoading ? "Loading..." : "Load More Videos"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}