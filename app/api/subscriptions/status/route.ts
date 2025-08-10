import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const followingId = searchParams.get("followingId")

    if (!followingId) {
      return NextResponse.json({ error: "followingId is required" }, { status: 400 })
    }

    // Check if subscribed
    const subscription = await db.subscription.findUnique({
      where: {
        followerId_followingId: {
          followerId: user.id,
          followingId: followingId
        }
      }
    })

    // Get follower count
    const followerCount = await db.subscription.count({
      where: { followingId: followingId }
    })

    return NextResponse.json({
      subscribed: !!subscription,
      followerCount
    })

  } catch (error) {
    console.error("Subscription status error:", error)
    return NextResponse.json({ error: "Failed to check status" }, { status: 500 })
  }
}