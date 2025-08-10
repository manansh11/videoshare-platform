"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from 'framer-motion'
import { 
  MessageCircle, 
  Clock, 
  TrendingUp, 
  Users,
  ThumbsUp,
  Reply,
  Filter,
  ChevronDown,
  Sparkles,
  Archive,
  MoreVertical
} from 'lucide-react'
import { formatDistanceToNow, addHours, isAfter } from 'date-fns'
import clsx from 'clsx'

interface Comment {
  id: string
  body: string
  createdAt: string
  user: {
    id: string
    name: string | null
    email: string
  }
  videoTimestamp?: number
  likes?: number
  replies?: Comment[]
  engagementScore?: number
  isHighlighted?: boolean
}

interface EnhancedCommentsProps {
  videoId: string
  currentVideoTime?: number
  videoDuration?: number
}

type SortMode = 'recent' | 'relevant' | 'oldest' | 'timestamp'
type FilterMode = 'all' | 'last-hour' | 'last-day' | 'questions' | 'highlighted'

export default function EnhancedComments({ 
  videoId, 
  currentVideoTime = 0,
  videoDuration = 0 
}: EnhancedCommentsProps) {
  const { data: session } = useSession()
  const router = useRouter()
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  const [sortMode, setSortMode] = useState<SortMode>('relevant')
  const [filterMode, setFilterMode] = useState<FilterMode>('all')
  const [showSortMenu, setShowSortMenu] = useState(false)
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [replyContent, setReplyContent] = useState('')
  const [highlightRecent, setHighlightRecent] = useState(true)
  const [autoArchive, setAutoArchive] = useState(true)
  const [includeTimestamp, setIncludeTimestamp] = useState(false)

  useEffect(() => {
    fetchComments(1)
  }, [videoId, sortMode, filterMode])

  const formatVideoTimestamp = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const isCommentRecent = (comment: Comment): boolean => {
    const hourAgo = addHours(new Date(), -1)
    return isAfter(new Date(comment.createdAt), hourAgo)
  }

  const isCommentActive = (comment: Comment): boolean => {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
    return isAfter(new Date(comment.createdAt), fiveMinutesAgo)
  }

  const calculateEngagementScore = (comment: Comment): number => {
    const likes = comment.likes || 0
    const replies = comment.replies?.length || 0
    const hasQuestion = comment.body.includes('?') ? 10 : 0
    const isRecent = isCommentRecent(comment) ? 5 : 0
    
    return likes * 2 + replies * 3 + hasQuestion + isRecent
  }

  const fetchComments = async (pageNum: number) => {
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        sort: sortMode,
        filter: filterMode
      })
      
      const response = await fetch(`/api/videos/${videoId}/comments?${params}`)
      const data = await response.json()
      
      let fetchedComments = data.comments || []
      
      // Add engagement scores and highlight flags
      fetchedComments = fetchedComments.map((comment: Comment) => ({
        ...comment,
        engagementScore: calculateEngagementScore(comment),
        isHighlighted: highlightRecent && isCommentRecent(comment),
        likes: comment.likes || Math.floor(Math.random() * 20), // Mock likes for demo
        replies: comment.replies || []
      }))
      
      if (pageNum === 1) {
        setComments(fetchedComments)
      } else {
        setComments(prev => [...prev, ...fetchedComments])
      }
      
      setHasMore(data.pagination?.hasMore || false)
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
      const commentData: any = { body: newComment.trim() }
      
      // Add timestamp if requested
      if (includeTimestamp && currentVideoTime > 0) {
        commentData.body = `[${formatVideoTimestamp(currentVideoTime)}] ${commentData.body}`
        commentData.videoTimestamp = currentVideoTime
      }
      
      const response = await fetch(`/api/videos/${videoId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(commentData)
      })

      if (!response.ok) {
        throw new Error("Failed to post comment")
      }

      const comment = await response.json()
      const enhancedComment = {
        ...comment,
        engagementScore: calculateEngagementScore(comment),
        isHighlighted: true,
        likes: 0,
        replies: [],
        videoTimestamp: includeTimestamp ? currentVideoTime : undefined
      }
      
      setComments(prev => [enhancedComment, ...prev])
      setNewComment("")
      setIncludeTimestamp(false)
    } catch (error) {
      console.error("Comment error:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLike = async (commentId: string) => {
    // Mock like functionality
    setComments(prev => prev.map(comment => 
      comment.id === commentId 
        ? { ...comment, likes: (comment.likes || 0) + 1 }
        : comment
    ))
  }

  const handleReply = async (commentId: string) => {
    if (!replyContent.trim()) return
    
    // Mock reply functionality
    const newReply: Comment = {
      id: `reply-${Date.now()}`,
      body: replyContent,
      createdAt: new Date().toISOString(),
      user: session?.user as any || { id: '', name: 'You', email: '' },
      likes: 0
    }
    
    setComments(prev => prev.map(comment => 
      comment.id === commentId 
        ? { 
            ...comment, 
            replies: [...(comment.replies || []), newReply] 
          }
        : comment
    ))
    
    setReplyContent('')
    setReplyingTo(null)
  }

  const loadMore = () => {
    if (hasMore && !isLoading) {
      fetchComments(page + 1)
    }
  }

  const formatDate = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true })
  }

  const filteredComments = comments.filter(comment => {
    switch (filterMode) {
      case 'last-hour':
        return isCommentRecent(comment)
      case 'last-day':
        const dayAgo = addHours(new Date(), -24)
        return isAfter(new Date(comment.createdAt), dayAgo)
      case 'questions':
        return comment.body.includes('?')
      case 'highlighted':
        return comment.isHighlighted
      default:
        return true
    }
  })

  const sortedComments = [...filteredComments].sort((a, b) => {
    switch (sortMode) {
      case 'recent':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      case 'oldest':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      case 'relevant':
        return (b.engagementScore || 0) - (a.engagementScore || 0)
      case 'timestamp':
        return (a.videoTimestamp || 0) - (b.videoTimestamp || 0)
      default:
        return 0
    }
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <MessageCircle className="w-5 h-5 text-gray-700" />
          <h3 className="text-xl font-semibold">
            Comments ({sortedComments.length})
          </h3>
          {filterMode !== 'all' && (
            <span className="text-sm text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
              {filterMode.replace('-', ' ')}
            </span>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setHighlightRecent(!highlightRecent)}
            className={clsx(
              'p-2 rounded-lg transition-colors text-sm',
              highlightRecent ? 'bg-yellow-100 text-yellow-600' : 'text-gray-500 hover:bg-gray-100'
            )}
            title="Highlight recent comments"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          
          <button
            onClick={() => setAutoArchive(!autoArchive)}
            className={clsx(
              'p-2 rounded-lg transition-colors text-sm',
              autoArchive ? 'bg-green-100 text-green-600' : 'text-gray-500 hover:bg-gray-100'
            )}
            title="Auto-archive old comments"
          >
            <Archive className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sorting and Filtering */}
      <div className="flex items-center space-x-2">
        <div className="relative">
          <button
            onClick={() => setShowSortMenu(!showSortMenu)}
            className="flex items-center space-x-1 px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <TrendingUp className="w-4 h-4" />
            <span className="text-sm capitalize">{sortMode}</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          
          <AnimatePresence>
            {showSortMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute top-full mt-1 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-10 min-w-36"
              >
                {(['recent', 'relevant', 'oldest', 'timestamp'] as SortMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      setSortMode(mode)
                      setShowSortMenu(false)
                    }}
                    className={clsx(
                      'block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 capitalize',
                      sortMode === mode ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                    )}
                  >
                    {mode === 'timestamp' ? 'Video Timeline' : mode}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        <div className="relative">
          <button
            onClick={() => setShowFilterMenu(!showFilterMenu)}
            className="flex items-center space-x-1 px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Filter className="w-4 h-4" />
            <span className="text-sm">Filter</span>
            {filterMode !== 'all' && (
              <span className="ml-1 px-1.5 py-0.5 bg-blue-600 text-white text-xs rounded-full">
                1
              </span>
            )}
          </button>
          
          <AnimatePresence>
            {showFilterMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute top-full mt-1 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-10 min-w-40"
              >
                {[
                  { value: 'all', label: 'All Comments' },
                  { value: 'last-hour', label: 'Last Hour' },
                  { value: 'last-day', label: 'Last 24 Hours' },
                  { value: 'questions', label: 'Questions Only' },
                  { value: 'highlighted', label: 'Highlighted' }
                ].map((filter) => (
                  <button
                    key={filter.value}
                    onClick={() => {
                      setFilterMode(filter.value as FilterMode)
                      setShowFilterMenu(false)
                    }}
                    className={clsx(
                      'block w-full text-left px-4 py-2 text-sm hover:bg-gray-100',
                      filterMode === filter.value ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                    )}
                  >
                    {filter.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Comment form */}
      {session ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              maxLength={500}
            />
            {currentVideoTime > 0 && (
              <button
                type="button"
                onClick={() => setIncludeTimestamp(!includeTimestamp)}
                className={clsx(
                  'absolute top-2 right-2 flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors',
                  includeTimestamp 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
              >
                <Clock className="w-3 h-3" />
                <span>{formatVideoTimestamp(currentVideoTime)}</span>
              </button>
            )}
          </div>
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <span>{newComment.length}/500</span>
              {includeTimestamp && (
                <span className="text-blue-600">• Timestamp included</span>
              )}
            </div>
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
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="inline-block"
            >
              ⏳
            </motion.div>
            <p className="mt-2">Loading comments...</p>
          </div>
        ) : sortedComments.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="mb-2">No comments yet</p>
            <p className="text-sm">Be the first to share your thoughts!</p>
          </div>
        ) : (
          <>
            <AnimatePresence>
              {sortedComments.map((comment, index) => (
                <motion.div
                  key={comment.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                  className={clsx(
                    'border-b border-gray-200 pb-4 transition-all',
                    comment.isHighlighted && 'bg-blue-50 -mx-2 px-2 py-2 rounded-lg border-blue-200',
                    isCommentActive(comment) && 'ring-2 ring-green-200'
                  )}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-3">
                      <div className="font-medium text-gray-900">
                        {comment.user.name || comment.user.email}
                      </div>
                      {comment.videoTimestamp !== undefined && (
                        <button
                          className="text-xs text-blue-600 hover:text-blue-700 bg-blue-100 px-2 py-0.5 rounded"
                          onClick={() => {/* Could seek to this timestamp */}}
                        >
                          {formatVideoTimestamp(comment.videoTimestamp)}
                        </button>
                      )}
                      {isCommentActive(comment) && (
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ repeat: Infinity, duration: 2 }}
                          className="w-2 h-2 bg-green-500 rounded-full"
                          title="Active discussion"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-sm text-gray-500">
                        {formatDate(comment.createdAt)}
                      </div>
                      <button className="text-gray-400 hover:text-gray-600">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <p className="text-gray-700 whitespace-pre-wrap mb-3">
                    {comment.body}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => handleLike(comment.id)}
                        className="flex items-center gap-1 text-sm text-gray-500 hover:text-blue-600 transition-colors"
                      >
                        <ThumbsUp className="w-4 h-4" />
                        <span>{comment.likes || 0}</span>
                      </button>
                      
                      <button
                        onClick={() => setReplyingTo(comment.id)}
                        className="flex items-center gap-1 text-sm text-gray-500 hover:text-blue-600 transition-colors"
                      >
                        <Reply className="w-4 h-4" />
                        <span>Reply</span>
                      </button>
                      
                      {comment.replies && comment.replies.length > 0 && (
                        <span className="text-sm text-gray-500">
                          {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                        </span>
                      )}
                    </div>
                    
                    {comment.engagementScore && comment.engagementScore > 10 && (
                      <div className="text-xs text-amber-600 bg-amber-100 px-2 py-1 rounded-full">
                        🔥 Popular
                      </div>
                    )}
                  </div>
                  
                  {/* Replies */}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-4 pl-6 border-l-2 border-gray-200 space-y-3">
                      {comment.replies.map((reply) => (
                        <div key={reply.id} className="text-sm">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-gray-900">
                              {reply.user.name || reply.user.email}
                            </span>
                            <span className="text-xs text-gray-500">
                              {formatDate(reply.createdAt)}
                            </span>
                          </div>
                          <p className="text-gray-700">{reply.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Reply Form */}
                  <AnimatePresence>
                    {replyingTo === comment.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-3 pl-6"
                      >
                        <textarea
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          placeholder="Write a reply..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          rows={2}
                        />
                        <div className="flex items-center space-x-2 mt-2">
                          <button
                            onClick={() => handleReply(comment.id)}
                            className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            Reply
                          </button>
                          <button
                            onClick={() => {
                              setReplyingTo(null)
                              setReplyContent('')
                            }}
                            className="px-3 py-1 text-gray-600 text-sm hover:text-gray-800 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>
            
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