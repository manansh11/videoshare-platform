"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"

interface LikeButtonProps {
  videoId: string
  initialLiked?: boolean
  initialCount: number
}

export default function LikeButton({ videoId, initialLiked = false, initialCount }: LikeButtonProps) {
  const { data: session } = useSession()
  const router = useRouter()
  const [liked, setLiked] = useState(initialLiked)
  const [count, setCount] = useState(initialCount)
  const [isLoading, setIsLoading] = useState(false)

  const handleLike = async () => {
    if (!session) {
      router.push("/auth/signin")
      return
    }

    if (isLoading) return

    setIsLoading(true)
    
    try {
      const response = await fetch(`/api/videos/${videoId}/like`, {
        method: "POST"
      })

      if (!response.ok) {
        throw new Error("Failed to toggle like")
      }

      const data = await response.json()
      setLiked(data.liked)
      setCount(data.likeCount)
    } catch (error) {
      console.error("Like error:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button
      onClick={handleLike}
      disabled={isLoading}
      className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-colors ${
        liked
          ? "bg-red-500 text-white border-red-500"
          : "bg-white text-gray-700 border-gray-300 hover:border-red-500 hover:text-red-500"
      } ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      <span className="text-lg">{liked ? "❤️" : "🤍"}</span>
      <span className="font-medium">{count}</span>
    </button>
  )
}