"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"

interface SubscriptionButtonProps {
  userId: string
  className?: string
}

export default function SubscriptionButton({ userId, className = "" }: SubscriptionButtonProps) {
  const { data: session } = useSession()
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [followerCount, setFollowerCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (session?.user && userId !== session.user.id) {
      fetchSubscriptionStatus()
    }
  }, [session, userId])

  const fetchSubscriptionStatus = async () => {
    try {
      const response = await fetch(`/api/subscriptions/status?followingId=${userId}`)
      if (response.ok) {
        const data = await response.json()
        setIsSubscribed(data.subscribed)
        setFollowerCount(data.followerCount)
      }
    } catch (error) {
      console.error("Failed to fetch subscription status:", error)
    }
  }

  const handleSubscribe = async () => {
    if (!session?.user || isLoading) return
    
    setIsLoading(true)
    try {
      const method = isSubscribed ? "DELETE" : "POST"
      const url = isSubscribed 
        ? `/api/subscriptions?followingId=${userId}`
        : `/api/subscriptions`
      
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json"
        },
        body: method === "POST" ? JSON.stringify({ followingId: userId }) : undefined
      })

      if (response.ok) {
        const data = await response.json()
        setIsSubscribed(data.subscribed)
        setFollowerCount(data.followerCount)
      } else {
        const error = await response.json()
        console.error("Subscription error:", error)
      }
    } catch (error) {
      console.error("Failed to update subscription:", error)
    } finally {
      setIsLoading(false)
    }
  }

  // Don't show button for own profile or if not logged in
  if (!session?.user || userId === session.user.id) {
    return (
      <div className={`text-sm text-gray-500 ${className}`}>
        {followerCount > 0 ? `${followerCount} follower${followerCount !== 1 ? 's' : ''}` : 'No followers yet'}
      </div>
    )
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        onClick={handleSubscribe}
        disabled={isLoading}
        className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
          isSubscribed
            ? "bg-gray-600 text-white hover:bg-gray-700"
            : "bg-red-600 text-white hover:bg-red-700"
        } ${isLoading ? "opacity-50 cursor-not-allowed" : "hover:shadow-md transform hover:scale-105"}`}
      >
        {isLoading ? "..." : isSubscribed ? "Following" : "Follow"}
      </button>
      <span className="text-sm text-gray-500">
        {followerCount} follower{followerCount !== 1 ? 's' : ''}
      </span>
    </div>
  )
}