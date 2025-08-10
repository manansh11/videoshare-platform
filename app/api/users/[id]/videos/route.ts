import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50)
    const offset = (page - 1) * limit

    // Check if user exists
    const user = await db.user.findUnique({
      where: { id: params.id },
      select: { id: true }
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const videos = await db.video.findMany({
      where: { userId: params.id },
      orderBy: { createdAt: "desc" },
      skip: offset,
      take: limit,
      include: {
        _count: {
          select: { likes: true, comments: true }
        }
      }
    })

    const videosWithUrls = videos.map(video => ({
      id: video.id,
      title: video.title,
      description: video.description,
      duration: video.durationSec,
      viewCount: video.viewCount,
      tags: video.tags,
      posterUrl: `/api/stream/posters/${video.id}.jpg`,
      likeCount: video._count.likes,
      commentCount: video._count.comments,
      createdAt: video.createdAt
    }))

    return NextResponse.json({
      videos: videosWithUrls,
      pagination: {
        page,
        limit,
        hasMore: videos.length === limit
      }
    })

  } catch (error) {
    console.error("Failed to fetch user videos:", error)
    return NextResponse.json({ error: "Failed to fetch videos" }, { status: 500 })
  }
}