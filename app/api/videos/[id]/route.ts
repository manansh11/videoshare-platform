import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const video = await db.video.findUnique({
      where: { id: params.id },
      include: {
        user: {
          select: { id: true, name: true, email: true }
        },
        _count: {
          select: { likes: true, comments: true }
        }
      }
    })

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 })
    }

    return NextResponse.json({
      id: video.id,
      title: video.title,
      description: video.description,
      duration: video.durationSec,
      viewCount: video.viewCount,
      tags: video.tags,
      hlsUrl: `/api/stream/hls/${video.id}/master.m3u8`,
      posterUrl: `/api/stream/posters/${video.id}.jpg`,
      user: video.user,
      likeCount: video._count.likes,
      commentCount: video._count.comments,
      createdAt: video.createdAt
    })

  } catch (error) {
    console.error("Failed to fetch video:", error)
    return NextResponse.json({ error: "Failed to fetch video" }, { status: 500 })
  }
}