import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { rateLimit } from "@/lib/ratelimit"
import { createFollowNotification } from "@/lib/notifications"

const subscriptionSchema = z.object({
  followingId: z.string().cuid()
})

// Subscribe to a creator
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Rate limiting
    const rateLimitResult = rateLimit(`subscribe:${user.id}`, 10, 60000) // 10 subscribes per minute
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: "Rate limit exceeded" }, 
        { status: 429 }
      )
    }

    const body = await request.json()
    const validation = subscriptionSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validation.error.errors },
        { status: 400 }
      )
    }

    const { followingId } = validation.data

    // Can't subscribe to yourself
    if (followingId === user.id) {
      return NextResponse.json({ error: "Cannot subscribe to yourself" }, { status: 400 })
    }

    // Check if target user exists
    const targetUser = await db.user.findUnique({
      where: { id: followingId },
      select: { id: true, name: true, email: true }
    })

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check if already subscribed
    const existingSubscription = await db.subscription.findUnique({
      where: {
        followerId_followingId: {
          followerId: user.id,
          followingId: followingId
        }
      }
    })

    if (existingSubscription) {
      return NextResponse.json({ error: "Already subscribed" }, { status: 400 })
    }

    // Create subscription
    await db.subscription.create({
      data: {
        followerId: user.id,
        followingId: followingId
      }
    })

    // Create notification for the followed user (async)
    createFollowNotification(followingId, user.id).catch(
      error => console.error("Failed to create follow notification:", error)
    )

    // Get updated follower count
    const followerCount = await db.subscription.count({
      where: { followingId: followingId }
    })

    return NextResponse.json({
      success: true,
      subscribed: true,
      followerCount,
      message: `Subscribed to ${targetUser.name || targetUser.email.split('@')[0]}`
    })

  } catch (error) {
    console.error("Subscription error:", error)
    return NextResponse.json({ error: "Subscription failed" }, { status: 500 })
  }
}

// Unsubscribe from a creator
export async function DELETE(request: NextRequest) {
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

    // Find and delete subscription
    const subscription = await db.subscription.findUnique({
      where: {
        followerId_followingId: {
          followerId: user.id,
          followingId: followingId
        }
      }
    })

    if (!subscription) {
      return NextResponse.json({ error: "Not subscribed" }, { status: 400 })
    }

    await db.subscription.delete({
      where: { id: subscription.id }
    })

    // Get updated follower count
    const followerCount = await db.subscription.count({
      where: { followingId: followingId }
    })

    return NextResponse.json({
      success: true,
      subscribed: false,
      followerCount,
      message: "Unsubscribed successfully"
    })

  } catch (error) {
    console.error("Unsubscribe error:", error)
    return NextResponse.json({ error: "Unsubscribe failed" }, { status: 500 })
  }
}