import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { rateLimit } from "@/lib/ratelimit"
import { createLikeNotification } from "@/lib/notifications"

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Rate limiting
    const rateLimitResult = rateLimit(`like:${user.id}`, 30, 60000) // 30 likes per minute
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: "Rate limit exceeded" }, 
        { status: 429 }
      )
    }

    const videoId = params.id

    // Check if video exists
    const video = await db.video.findUnique({
      where: { id: videoId }
    })

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 })
    }

    // Check if already liked
    const existingLike = await db.like.findUnique({
      where: {
        userId_videoId: {
          userId: user.id,
          videoId: videoId
        }
      }
    })

    let liked = false

    if (existingLike) {
      // Unlike
      await db.like.delete({
        where: { id: existingLike.id }
      })
      liked = false
    } else {
      // Like
      await db.like.create({
        data: {
          userId: user.id,
          videoId: videoId
        }
      })
      liked = true

      // Create notification for video owner (async)
      createLikeNotification(videoId, user.id).catch(
        error => console.error("Failed to create like notification:", error)
      )
    }

    // Get updated like count
    const likeCount = await db.like.count({
      where: { videoId: videoId }
    })

    return NextResponse.json({
      liked,
      likeCount
    })

  } catch (error) {
    console.error("Like toggle error:", error)
    return NextResponse.json({ error: "Like operation failed" }, { status: 500 })
  }
}