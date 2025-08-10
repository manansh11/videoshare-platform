import { NextRequest, NextResponse } from "next/server"
import { unlink } from "fs/promises"
import { existsSync } from "fs"
import path from "path"
import { db } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./data"

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get video details to check ownership
    const video = await db.video.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        userId: true,
        originalPath: true,
        hlsPath: true,
        posterPath: true,
        user: { select: { id: true } }
      }
    })

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 })
    }

    // Check if user owns the video or is admin
    if (video.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    // Delete database records (comments, likes will cascade)
    await db.video.delete({
      where: { id: params.id }
    })

    // Delete files from disk
    const filesToDelete = [
      video.originalPath,
      video.posterPath
    ]

    // Delete HLS directory
    const hlsDir = path.dirname(video.hlsPath)
    
    // Clean up files
    for (const filePath of filesToDelete) {
      try {
        if (existsSync(filePath)) {
          await unlink(filePath)
        }
      } catch (err) {
        console.warn(`Failed to delete file ${filePath}:`, err)
      }
    }

    // Clean up HLS directory (requires recursive deletion)
    try {
      if (existsSync(hlsDir)) {
        const { rmdir } = await import("fs/promises")
        await rmdir(hlsDir, { recursive: true })
      }
    } catch (err) {
      console.warn(`Failed to delete HLS directory ${hlsDir}:`, err)
    }

    return NextResponse.json({ 
      success: true, 
      message: "Video deleted successfully" 
    })

  } catch (error) {
    console.error("Video deletion error:", error)
    return NextResponse.json(
      { error: "Failed to delete video" },
      { status: 500 }
    )
  }
}