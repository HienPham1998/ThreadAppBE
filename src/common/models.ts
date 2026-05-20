export type Platform = "ios" | "android";
export type ActivityType =
  | "like"
  | "reply"
  | "follow"
  | "follow_request"
  | "mention"
  | "verified";

export interface User {
  id: string;
  email?: string;
  displayName: string;
  username: string;
  avatarUrl?: string;
  bio?: string;
  followerCount?: string;
  profileLink?: string;
  isPrivate?: boolean;
  isVerified?: boolean;
  hasStory?: boolean;
  isStorySeen?: boolean;
  createdAt: string;
}

export interface Session {
  refreshToken: string;
  accessToken: string;
  userId: string;
  deviceId: string;
  createdAt: string;
}

export interface Post {
  id: string;
  authorId: string;
  content: string;
  mediaUrls: string[];
  likeCount: number;
  replyCount: number;
  repostCount: number;
  likedBy: Set<string>;
  createdAt: string;
}

export interface Reply {
  id: string;
  postId: string;
  authorId: string;
  content: string;
  createdAt: string;
}

export interface Activity {
  id: string;
  userId: string;
  actorId: string;
  type: ActivityType;
  targetPostId: string;
  isRead: boolean;
  createdAt: string;
}

export interface PushToken {
  id: string;
  userId: string;
  token: string;
  platform: Platform;
  createdAt: string;
}
