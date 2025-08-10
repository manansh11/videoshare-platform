import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { rateLimit } from "@/lib/ratelimit"
import { createCommentNotification } from "@/lib/notifications"

const commentSchema = z.object({
  body: z.string().min(1).max(500)
})

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50)
    const offset = (page - 1) * limit

    const comments = await db.comment.findMany({
      where: { videoId: params.id },
      orderBy: { createdAt: "desc" },
      skip: offset,
      take: limit,
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      }
    })

    return NextResponse.json({
      comments,
      pagination: {
        page,
        limit,
        hasMore: comments.length === limit
      }
    })

  } catch (error) {
    console.error("Failed to fetch comments:", error)
    return NextResponse.json({ error: "Failed to fetch comments" }, { status: 500 })
  }
}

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
    const rateLimitResult = rateLimit(`comment:${user.id}`, 10, 60000) // 10 comments per minute
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: "Rate limit exceeded" }, 
        { status: 429 }
      )
    }

    const body = await request.json()
    const validation = commentSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validation.error.errors },
        { status: 400 }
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

    // Create comment
    const comment = await db.comment.create({
      data: {
        userId: user.id,
        videoId: videoId,
        body: validation.data.body
      },
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      }
    })

    // Create notification for video owner (async)
    createCommentNotification(videoId, user.id, validation.data.body).catch(
      error => console.error("Failed to create comment notification:", error)
    )

    return NextResponse.json(comment, { status: 201 })

  } catch (error) {
    console.error("Comment creation error:", error)
    return NextResponse.json({ error: "Comment creation failed" }, { status: 500 })
  }
}