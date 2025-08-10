"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"

interface SubscriptionButtonProps {
  userId: string
  userName: string
  className?: string
}

export default function SubscriptionButton({ userId, userName, className = "" }: SubscriptionButtonProps) {
  const { data: session } = useSession()
  const [isFollowing, setIsFollowing] = useState(false)
  const [followerCount, setFollowerCount] = useState(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (session && userId) {
      checkSubscriptionStatus()
    }
  }, [session, userId])

  const checkSubscriptionStatus = async () => {
    try {
      const response = await fetch(`/api/subscriptions/status?userId=${userId}`)
      if (response.ok) {
        const data = await response.json()
        setIsFollowing(data.isFollowing)
        setFollowerCount(data.followerCount)
      }
    } catch (error) {
      console.error("Failed to check subscription status:", error)
    }
  }

  const handleSubscription = async () => {
    if (!session) {
      // Redirect to sign in
      window.location.href = "/auth/signin"
      return
    }

    if (userId === session.user.id) {
      return // Can't follow yourself
    }

    setLoading(true)
    try {
      const method = isFollowing ? "DELETE" : "POST"
      const response = await fetch("/api/subscriptions", {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ followingId: userId }),
      })

      if (response.ok) {
        setIsFollowing(!isFollowing)
        setFollowerCount(prev => isFollowing ? prev - 1 : prev + 1)
      } else {
        console.error("Failed to update subscription")
      }
    } catch (error) {
      console.error("Subscription error:", error)
    } finally {
      setLoading(false)
    }
  }

  // Don't show button for own profile
  if (session && userId === session.user.id) {
    return null
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <button
        onClick={handleSubscription}
        disabled={loading}
        className={`px-4 py-2 rounded-full font-medium transition-all duration-200 disabled:opacity-50 ${
          isFollowing
            ? "bg-gray-200 text-gray-700 hover:bg-gray-300"
            : "bg-red-600 text-white hover:bg-red-700 hover:shadow-md"
        }`}
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            {isFollowing ? "Unfollowing..." : "Following..."}
          </span>
        ) : (
          <span className="flex items-center gap-2">
            {isFollowing ? (
              <>
                <span>✓</span>
                Following
              </>
            ) : (
              <>
                <span>➕</span>
                Follow
              </>
            )}
          </span>
        )}
      </button>
      
      <div className="text-sm text-gray-600">
        <span className="font-medium">{followerCount.toLocaleString()}</span>{" "}
        follower{followerCount !== 1 ? "s" : ""}
      </div>
    </div>
  )
}