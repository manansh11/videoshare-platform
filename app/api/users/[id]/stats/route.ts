import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get user's videos with counts
    const videos = await db.video.findMany({
      where: { userId: params.id },
      include: {
        _count: {
          select: { likes: true, comments: true }
        }
      }
    })

    if (!videos) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const stats = {
      videoCount: videos.length,
      totalLikes: videos.reduce((sum, video) => sum + video._count.likes, 0),
      totalComments: videos.reduce((sum, video) => sum + video._count.comments, 0),
      totalViews: 0 // Placeholder for when we add view tracking
    }

    return NextResponse.json(stats)

  } catch (error) {
    console.error("Failed to fetch user stats:", error)
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 })
  }
}