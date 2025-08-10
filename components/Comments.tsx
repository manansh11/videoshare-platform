"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"

interface Comment {
  id: string
  body: string
  createdAt: string
  user: {
    id: string
    name: string | null
    email: string
  }
}

interface CommentsProps {
  videoId: string
}

export default function Comments({ videoId }: CommentsProps) {
  const { data: session } = useSession()
  const router = useRouter()
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchComments(1)
  }, [videoId])

  const fetchComments = async (pageNum: number) => {
    try {
      const response = await fetch(`/api/videos/${videoId}/comments?page=${pageNum}`)
      const data = await response.json()
      
      if (pageNum === 1) {
        setComments(data.comments)
      } else {
        setComments(prev => [...prev, ...data.comments])
      }
      
      setHasMore(data.pagination.hasMore)
      setPage(pageNum)
    } catch (error) {
      console.error("Failed to fetch comments:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!session) {
      router.push("/auth/signin")
      return
    }

    if (!newComment.trim() || isSubmitting) return

    setIsSubmitting(true)
    
    try {
      const response = await fetch(`/api/videos/${videoId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ body: newComment.trim() })
      })

      if (!response.ok) {
        throw new Error("Failed to post comment")
      }

      const comment = await response.json()
      setComments(prev => [comment, ...prev])
      setNewComment("")
    } catch (error) {
      console.error("Comment error:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const loadMore = () => {
    if (hasMore && !isLoading) {
      fetchComments(page + 1)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-semibold">
        Comments ({comments.length})
      </h3>

      {/* Comment form */}
      {session ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows={3}
            maxLength={500}
          />
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">
              {newComment.length}/500
            </span>
            <button
              type="submit"
              disabled={!newComment.trim() || isSubmitting}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-600 transition-colors"
            >
              {isSubmitting ? "Posting..." : "Post Comment"}
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 bg-gray-50 rounded-lg text-center">
          <p className="text-gray-600 mb-2">Sign in to leave a comment</p>
          <button
            onClick={() => router.push("/auth/signin")}
            className="text-blue-500 hover:text-blue-600 font-medium"
          >
            Sign In
          </button>
        </div>
      )}

      {/* Comments list */}
      <div className="space-y-4">
        {isLoading && comments.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            Loading comments...
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            No comments yet. Be the first to comment!
          </div>
        ) : (
          <>
            {comments.map((comment) => (
              <div key={comment.id} className="border-b border-gray-200 pb-4">
                <div className="flex justify-between items-start mb-2">
                  <div className="font-medium text-gray-900">
                    {comment.user.name || comment.user.email}
                  </div>
                  <div className="text-sm text-gray-500">
                    {formatDate(comment.createdAt)}
                  </div>
                </div>
                <p className="text-gray-700 whitespace-pre-wrap">
                  {comment.body}
                </p>
              </div>
            ))}
            
            {hasMore && (
              <div className="text-center">
                <button
                  onClick={loadMore}
                  disabled={isLoading}
                  className="px-4 py-2 text-blue-500 hover:text-blue-600 font-medium disabled:opacity-50"
                >
                  {isLoading ? "Loading..." : "Load More Comments"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}