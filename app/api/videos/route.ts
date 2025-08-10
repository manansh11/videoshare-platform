import { NextRequest, NextResponse } from "next/server"
import { writeFile, mkdir } from "fs/promises"
import { existsSync } from "fs"
import path from "path"
import { randomUUID } from "crypto"
import { z } from "zod"
import { db } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { rateLimit } from "@/lib/ratelimit"
import { transcodeToHLS, generatePoster, getVideoDuration } from "@/lib/ffmpeg"
import { createVideoUploadNotifications } from "@/lib/notifications"

const uploadSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  tags: z.string().max(200).optional(),
})

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./data"
const MAX_FILE_SIZE = 2 * 1024 * 1024 * 1024 // 2GB

// Configure route for large file uploads
export const runtime = 'nodejs'
export const maxDuration = 300 // 5 minutes

export async function POST(request: NextRequest) {
  console.log("=== UPLOAD REQUEST RECEIVED ===")
  try {
    console.log("Getting current user...")
    const user = await getCurrentUser()
    console.log("User result:", user ? `${user.email} (${user.id})` : "No user found")
    if (!user) {
      console.log("Returning 401 - not authenticated")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Rate limiting
    const rateLimitResult = rateLimit(`upload:${user.id}`, 5, 60000) // 5 uploads per minute
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: "Rate limit exceeded" }, 
        { status: 429 }
      )
    }

    console.log("Parsing form data...")
    const formData = await request.formData()
    console.log("Form data parsed successfully")
    
    const file = formData.get("file") as File
    const title = formData.get("title") as string
    const description = formData.get("description") as string
    const tags = formData.get("tags") as string

    console.log("File received:", file ? `${file.name} (${file.size} bytes)` : "No file")
    console.log("Title:", title)

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE) {
      console.log("File too large:", file.size)
      return NextResponse.json(
        { error: "File too large. Max size is 2GB" }, 
        { status: 400 }
      )
    }

    console.log("Validating input...")
    console.log("Title:", title, "Description:", description, "Tags:", tags)
    
    // Handle null values by converting to undefined
    const cleanDescription = description === null || description === "" ? undefined : description
    const cleanTags = tags === null || tags === "" ? undefined : tags
    
    const validation = uploadSchema.safeParse({ 
      title, 
      description: cleanDescription,
      tags: cleanTags
    })
    if (!validation.success) {
      console.log("Validation failed:", validation.error.errors)
      return NextResponse.json(
        { error: "Invalid input", details: validation.error.errors },
        { status: 400 }
      )
    }
    console.log("Input validation passed")

    // Create directories
    console.log("Creating directories...")
    const originalsDir = path.join(UPLOAD_DIR, "originals")
    const hlsDir = path.join(UPLOAD_DIR, "hls")
    const postersDir = path.join(UPLOAD_DIR, "posters")

    for (const dir of [originalsDir, hlsDir, postersDir]) {
      if (!existsSync(dir)) {
        await mkdir(dir, { recursive: true })
      }
    }

    // Generate unique ID and file paths
    const videoId = randomUUID()
    console.log("Generated video ID:", videoId)
    const fileExtension = path.extname(file.name)
    const originalPath = path.join(originalsDir, `${videoId}${fileExtension}`)
    const hlsPath = path.join(hlsDir, videoId)
    const posterPath = path.join(postersDir, `${videoId}.jpg`)

    // Save original file
    console.log("Saving original file to:", originalPath)
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(originalPath, buffer)
    console.log("Original file saved successfully")

    try {
      // Get video duration
      const duration = await getVideoDuration(originalPath)

      // Generate poster
      await generatePoster(originalPath, posterPath, duration)

      // Transcode to HLS
      await transcodeToHLS(originalPath, hlsPath)

      // Save to database
      const video = await db.video.create({
        data: {
          id: videoId,
          userId: user.id,
          title: validation.data.title,
          description: cleanDescription,
          tags: cleanTags,
          originalPath,
          hlsPath: path.join(hlsPath, "master.m3u8"),
          posterPath,
          durationSec: duration,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true }
          },
          _count: {
            select: { likes: true, comments: true }
          }
        }
      })

      // Create notifications for followers (run async)
      createVideoUploadNotifications(video.id, user.id, video.title).catch(
        error => console.error("Failed to create upload notifications:", error)
      )

      return NextResponse.json({
        id: video.id,
        title: video.title,
        description: video.description,
        duration: video.durationSec,
        viewCount: video.viewCount,
        tags: video.tags,
        hlsUrl: `/api/stream/hls/${videoId}/master.m3u8`,
        posterUrl: `/api/stream/posters/${videoId}.jpg`,
        user: video.user,
        likeCount: video._count.likes,
        commentCount: video._count.comments,
        createdAt: video.createdAt
      })

    } catch (processingError) {
      console.error("Video processing failed:", processingError)
      return NextResponse.json(
        { error: "Video processing failed" },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error("=== UPLOAD ERROR ===")
    console.error("Error details:", error)
    console.error("Error stack:", error instanceof Error ? error.stack : "No stack trace")
    return NextResponse.json(
      { error: "Upload failed", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50)
    const offset = (page - 1) * limit
    const search = searchParams.get("search")

    const whereClause = search
      ? {
          OR: [
            { title: { contains: search } },
            { description: { contains: search } },
            { tags: { contains: search } },
            { user: { name: { contains: search } } },
            { user: { email: { contains: search } } }
          ]
        }
      : {}

    const videos = await db.video.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      skip: offset,
      take: limit,
      include: {
        user: {
          select: { id: true, name: true, email: true }
        },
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
      hlsUrl: `/api/stream/hls/${video.id}/master.m3u8`,
      posterUrl: `/api/stream/posters/${video.id}.jpg`,
      user: video.user,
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
    console.error("Failed to fetch videos:", error)
    return NextResponse.json(
      { error: "Failed to fetch videos" },
      { status: 500 }
    )
  }
}