import { NextRequest, NextResponse } from "next/server"
import { readFile, stat } from "fs/promises"
import { existsSync } from "fs"
import path from "path"

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./data"

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const pathSegments = params.path
    
    if (!pathSegments || pathSegments.length < 2) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 })
    }

    const [type, ...restPath] = pathSegments
    let filePath: string
    let contentType: string

    if (type === "hls") {
      filePath = path.join(UPLOAD_DIR, "hls", ...restPath)
      
      if (filePath.endsWith(".m3u8")) {
        contentType = "application/vnd.apple.mpegurl"
      } else if (filePath.endsWith(".ts")) {
        contentType = "video/mp2t"
      } else {
        return NextResponse.json({ error: "Invalid HLS file type" }, { status: 400 })
      }
    } else if (type === "posters") {
      filePath = path.join(UPLOAD_DIR, "posters", ...restPath)
      contentType = "image/jpeg"
    } else {
      return NextResponse.json({ error: "Invalid stream type" }, { status: 400 })
    }

    // Security: Prevent directory traversal
    const resolvedPath = path.resolve(filePath)
    const basePath = path.resolve(UPLOAD_DIR)
    
    if (!resolvedPath.startsWith(basePath)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    if (!existsSync(resolvedPath)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 })
    }

    const fileStats = await stat(resolvedPath)
    const fileBuffer = await readFile(resolvedPath)

    const response = new NextResponse(fileBuffer)
    response.headers.set("Content-Type", contentType)
    response.headers.set("Content-Length", fileStats.size.toString())
    
    // Add caching headers for HLS segments
    if (type === "hls") {
      if (filePath.endsWith(".ts")) {
        // Cache segments for a longer time
        response.headers.set("Cache-Control", "public, max-age=31536000, immutable")
      } else {
        // Cache playlists for a shorter time to allow for updates
        response.headers.set("Cache-Control", "public, max-age=60")
      }
    } else if (type === "posters") {
      response.headers.set("Cache-Control", "public, max-age=86400")
    }

    // Enable range requests for video segments
    const range = request.headers.get("range")
    if (range && type === "hls" && filePath.endsWith(".ts")) {
      const parts = range.replace(/bytes=/, "").split("-")
      const start = parseInt(parts[0], 10)
      const end = parts[1] ? parseInt(parts[1], 10) : fileStats.size - 1
      const chunkSize = (end - start) + 1
      
      const chunk = fileBuffer.slice(start, end + 1)
      
      const rangeResponse = new NextResponse(chunk, { status: 206 })
      rangeResponse.headers.set("Content-Range", `bytes ${start}-${end}/${fileStats.size}`)
      rangeResponse.headers.set("Accept-Ranges", "bytes")
      rangeResponse.headers.set("Content-Length", chunkSize.toString())
      rangeResponse.headers.set("Content-Type", contentType)
      
      return rangeResponse
    }

    return response

  } catch (error) {
    console.error("Stream error:", error)
    return NextResponse.json({ error: "Stream failed" }, { status: 500 })
  }
}