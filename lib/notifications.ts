import { db } from "./db"

export type NotificationType = "video_upload" | "like" | "comment" | "follow"

interface NotificationData {
  type: NotificationType
  title: string
  message: string
  metadata?: Record<string, any>
}

export async function createNotification(
  userId: string,
  data: NotificationData
) {
  try {
    await db.notification.create({
      data: {
        userId,
        type: data.type,
        title: data.title,
        message: data.message,
        metadata: data.metadata ? JSON.stringify(data.metadata) : null
      }
    })
  } catch (error) {
    console.error("Failed to create notification:", error)
  }
}

export async function createVideoUploadNotifications(
  videoId: string,
  creatorId: string,
  videoTitle: string
) {
  try {
    // Get all followers of the creator
    const followers = await db.subscription.findMany({
      where: { followingId: creatorId },
      select: { followerId: true }
    })

    // Create notifications for all followers
    const notificationPromises = followers.map(follower =>
      createNotification(follower.followerId, {
        type: "video_upload",
        title: "New Video Upload",
        message: `A creator you follow uploaded a new video: "${videoTitle}"`,
        metadata: {
          videoId,
          creatorId,
          videoTitle
        }
      })
    )

    await Promise.all(notificationPromises)
    
    console.log(`Created ${followers.length} video upload notifications`)
  } catch (error) {
    console.error("Failed to create video upload notifications:", error)
  }
}

export async function createLikeNotification(
  videoId: string,
  likerUserId: string
) {
  try {
    // Get video and its owner
    const video = await db.video.findUnique({
      where: { id: videoId },
      include: { user: { select: { id: true, name: true, email: true } } }
    })

    if (!video || video.userId === likerUserId) {
      return // Don't notify if video doesn't exist or user liked their own video
    }

    // Get liker info
    const liker = await db.user.findUnique({
      where: { id: likerUserId },
      select: { name: true, email: true }
    })

    if (!liker) return

    await createNotification(video.userId, {
      type: "like",
      title: "Video Liked",
      message: `${liker.name || liker.email} liked your video "${video.title}"`,
      metadata: {
        videoId,
        likerUserId,
        likerName: liker.name || liker.email
      }
    })
  } catch (error) {
    console.error("Failed to create like notification:", error)
  }
}

export async function createCommentNotification(
  videoId: string,
  commenterUserId: string,
  comment: string
) {
  try {
    // Get video and its owner
    const video = await db.video.findUnique({
      where: { id: videoId },
      include: { user: { select: { id: true, name: true, email: true } } }
    })

    if (!video || video.userId === commenterUserId) {
      return // Don't notify if video doesn't exist or user commented on their own video
    }

    // Get commenter info
    const commenter = await db.user.findUnique({
      where: { id: commenterUserId },
      select: { name: true, email: true }
    })

    if (!commenter) return

    await createNotification(video.userId, {
      type: "comment",
      title: "New Comment",
      message: `${commenter.name || commenter.email} commented on your video "${video.title}"`,
      metadata: {
        videoId,
        commenterUserId,
        commenterName: commenter.name || commenter.email,
        comment: comment.substring(0, 100) // Truncate long comments
      }
    })
  } catch (error) {
    console.error("Failed to create comment notification:", error)
  }
}

export async function createFollowNotification(
  followedUserId: string,
  followerUserId: string
) {
  try {
    // Get follower info
    const follower = await db.user.findUnique({
      where: { id: followerUserId },
      select: { name: true, email: true }
    })

    if (!follower) return

    await createNotification(followedUserId, {
      type: "follow",
      title: "New Follower",
      message: `${follower.name || follower.email} started following you`,
      metadata: {
        followerUserId,
        followerName: follower.name || follower.email
      }
    })
  } catch (error) {
    console.error("Failed to create follow notification:", error)
  }
}