import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

interface Props {
  params: {
    id: string
  }
}

export async function POST(request: NextRequest, { params }: Props) {
  try {
    const { id: videoId } = params
    const user = await getCurrentUser()
    
    // Get IP address for anonymous tracking
    const forwarded = request.headers.get("x-forwarded-for")
    const ip = forwarded ? forwarded.split(',')[0] : request.headers.get("x-real-ip") || "unknown"

    // Check if video exists
    const video = await db.video.findUnique({
      where: { id: videoId }
    })

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 })
    }

    // For logged-in users, check if they already viewed this video
    if (user) {
      const existingView = await db.videoView.findUnique({
        where: {
          userId_videoId: {
            userId: user.id,
            videoId: videoId
          }
        }
      })

      if (!existingView) {
        // Create new view record and increment view count
        await db.$transaction([
          db.videoView.create({
            data: {
              userId: user.id,
              videoId: videoId,
              ipAddress: ip
            }
          }),
          db.video.update({
            where: { id: videoId },
            data: { viewCount: { increment: 1 } }
          })
        ])
      }
    } else {
      // For anonymous users, check by IP address to prevent spam
      const existingAnonymousView = await db.videoView.findFirst({
        where: {
          videoId: videoId,
          userId: null,
          ipAddress: ip
        }
      })

      if (!existingAnonymousView) {
        await db.$transaction([
          db.videoView.create({
            data: {
              userId: null,
              videoId: videoId,
              ipAddress: ip
            }
          }),
          db.video.update({
            where: { id: videoId },
            data: { viewCount: { increment: 1 } }
          })
        ])
      }
    }

    // Return updated view count
    const updatedVideo = await db.video.findUnique({
      where: { id: videoId },
      select: { viewCount: true }
    })

    return NextResponse.json({ 
      success: true, 
      viewCount: updatedVideo?.viewCount || 0 
    })

  } catch (error) {
    console.error("View tracking error:", error)
    return NextResponse.json(
      { error: "Failed to track view" },
      { status: 500 }
    )
  }
}