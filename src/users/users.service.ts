import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { User } from "../common/models";
import { PrismaService } from "../prisma/prisma.service";
import { SearchUsersQueryDto } from "./dto/search-users-query.dto";
import { UpdateMeDto } from "./dto/update-me.dto";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  me(user: User) {
    return this.serializeUser(user);
  }

  async updateMe(dto: UpdateMeDto, user: User) {
    const data: {
      username?: string;
      bio?: string;
      avatarUrl?: string;
      isPrivate?: boolean;
    } = {};

    if (dto.username && dto.username !== user.username) {
      const normalized = dto.username.toLowerCase();
      const existingUser = await this.prisma.user.findUnique({
        where: { username: normalized },
        select: { id: true },
      });
      if (existingUser && existingUser.id !== user.id) {
        throw new ConflictException("Username is already taken");
      }
      data.username = normalized;
    }

    if (dto.bio !== undefined) data.bio = dto.bio;
    if (dto.avatarUrl !== undefined) data.avatarUrl = dto.avatarUrl;
    if (dto.isPrivate !== undefined) data.isPrivate = dto.isPrivate;

    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data,
    });

    return this.serializeUser(updatedUser);
  }

  async getByUsername(username: string, viewer?: User) {
    const user = await this.prisma.user.findUnique({
      where: { username: username.toLowerCase() },
      include: {
        posts: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          include: {
            author: true,
          },
        },
        replies: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          include: {
            author: true,
            post: {
              include: {
                author: true,
              },
            },
          },
        },
        followers: viewer
          ? {
              where: { followerId: viewer.id },
              select: { id: true },
            }
          : false,
        _count: {
          select: {
            followers: true,
            following: true,
          },
        },
      },
    });
    if (!user) {
      throw new NotFoundException("User not found");
    }

    const isFollowing = Boolean(user.followers?.length);
    const pendingFollowRequest =
      viewer && viewer.id !== user.id && !isFollowing
        ? await this.prisma.followRequest.findUnique({
            where: {
              requesterId_targetId: {
                requesterId: viewer.id,
                targetId: user.id,
              },
            },
            select: {
              id: true,
              status: true,
            },
          })
        : null;
    const followState = isFollowing
      ? "following"
      : pendingFollowRequest?.status === "pending"
        ? "requested"
        : "none";

    return {
      ...this.serializeUser(user),
      followerCount: String(user._count.followers),
      followingCount: user._count.following,
      following: isFollowing,
      isFollowing,
      followState,
      relationship: {
        viewerToActor: viewer?.id === user.id ? "self" : followState,
      },
      ...(pendingFollowRequest?.status === "pending"
        ? {
            followRequest: {
              id: pendingFollowRequest.id,
              status: pendingFollowRequest.status,
            },
          }
        : {}),
      isMe: viewer?.id === user.id,
      posts: user.posts.map((post) => this.serializePost(post)),
      replies: this.serializeRepliedPosts(user.replies),
    };
  }

  async searchUsers(query: SearchUsersQueryDto, viewer?: User) {
    const searchText = query.q?.trim();
    const users = await this.prisma.user.findMany({
      where: searchText
        ? {
            OR: [
              {
                username: {
                  contains: searchText.toLowerCase(),
                  mode: "insensitive",
                },
              },
              {
                displayName: {
                  contains: searchText,
                  mode: "insensitive",
                },
              },
            ],
          }
        : undefined,
      take: query.limit,
      orderBy: searchText
        ? [{ isVerified: "desc" }, { username: "asc" }]
        : [{ isVerified: "desc" }, { createdAt: "desc" }],
      include: {
        followers: viewer
          ? {
              where: { followerId: viewer.id },
              select: { id: true },
            }
          : false,
        followRequestsReceived: viewer
          ? {
              where: {
                requesterId: viewer.id,
                status: "pending",
              },
              select: {
                id: true,
                status: true,
              },
            }
          : false,
        _count: {
          select: {
            followers: true,
            following: true,
          },
        },
      },
    });

    return {
      data: users.map((user) => {
        const isFollowing = Boolean(user.followers?.length);
        const pendingFollowRequest = user.followRequestsReceived?.[0];
        const followState =
          viewer?.id === user.id
            ? "self"
            : isFollowing
              ? "following"
              : pendingFollowRequest
                ? "requested"
                : "none";

        return {
          ...this.serializeUser(user),
          followerCount: String(user._count.followers),
          followingCount: user._count.following,
          following: isFollowing,
          isFollowing,
          followState,
          relationship: {
            viewerToActor: followState,
          },
          ...(pendingFollowRequest
            ? {
                followRequest: {
                  id: pendingFollowRequest.id,
                  status: pendingFollowRequest.status,
                },
              }
            : {}),
          isMe: viewer?.id === user.id,
        };
      }),
      metadata: {
        query: searchText || "",
        count: users.length,
        limit: query.limit,
      },
    };
  }

  async follow(target: string, user: User) {
    const targetUser = await this.findTargetUser(target);
    if (targetUser.id === user.id) {
      throw new BadRequestException("You cannot follow yourself");
    }

    return this.prisma.$transaction(async (tx) => {
      const existingFollow = await tx.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: user.id,
            followingId: targetUser.id,
          },
        },
        select: { id: true },
      });

      if (existingFollow) {
        return this.serializeFollowState(tx, targetUser, "following");
      }

      if (targetUser.isPrivate) {
        const followRequest = await tx.followRequest.upsert({
          where: {
            requesterId_targetId: {
              requesterId: user.id,
              targetId: targetUser.id,
            },
          },
          create: {
            requesterId: user.id,
            targetId: targetUser.id,
            status: "pending",
          },
          update: {
            status: "pending",
          },
        });

        await tx.activity.create({
          data: {
            userId: targetUser.id,
            actorId: user.id,
            type: "follow_request",
            followRequestId: followRequest.id,
          },
        });

        return {
          ...(await this.serializeFollowState(tx, targetUser, "requested")),
          followRequest: {
            id: followRequest.id,
            status: followRequest.status,
          },
        };
      }

      await tx.follow.create({
        data: {
          followerId: user.id,
          followingId: targetUser.id,
        },
      });

      await tx.activity.create({
        data: {
          userId: targetUser.id,
          actorId: user.id,
          type: "follow",
        },
      });

      return this.serializeFollowState(tx, targetUser, "following");
    });
  }

  async unfollow(target: string, user: User) {
    const targetUser = await this.findTargetUser(target);
    if (targetUser.id === user.id) {
      throw new BadRequestException("You cannot unfollow yourself");
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.follow.deleteMany({
        where: {
          followerId: user.id,
          followingId: targetUser.id,
        },
      });

      await tx.followRequest.updateMany({
        where: {
          requesterId: user.id,
          targetId: targetUser.id,
          status: "pending",
        },
        data: {
          status: "hidden",
        },
      });
    });

    return this.serializeFollowState(this.prisma, targetUser, "none");
  }

  async toggleFollow(target: string, user: User) {
    const targetUser = await this.findTargetUser(target);
    if (targetUser.id === user.id) {
      throw new BadRequestException("You cannot follow yourself");
    }

    const existingFollow = await this.prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: user.id,
          followingId: targetUser.id,
        },
      },
      select: { id: true },
    });

    return existingFollow
      ? this.unfollow(targetUser.username, user)
      : this.follow(targetUser.username, user);
  }

  async getFollowers(username: string) {
    const targetUser = await this.findTargetUser(username);
    const followers = await this.prisma.follow.findMany({
      where: { followingId: targetUser.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { follower: true },
    });

    return {
      data: followers.map((follow) => ({
        ...this.serializeThreadUser(follow.follower),
        followedAt: follow.createdAt.toISOString(),
      })),
      metadata: {
        count: followers.length,
      },
    };
  }

  async getFollowing(username: string) {
    const targetUser = await this.findTargetUser(username);
    const following = await this.prisma.follow.findMany({
      where: { followerId: targetUser.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { following: true },
    });

    return {
      data: following.map((follow) => ({
        ...this.serializeThreadUser(follow.following),
        followedAt: follow.createdAt.toISOString(),
      })),
      metadata: {
        count: following.length,
      },
    };
  }

  private async findTargetUser(target: string) {
    const targetUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ id: target }, { username: target.toLowerCase() }],
      },
      select: {
        id: true,
        username: true,
        isPrivate: true,
      },
    });

    if (!targetUser) {
      throw new NotFoundException("User not found");
    }

    return targetUser;
  }

  private async serializeFollowState(
    prisma: Pick<PrismaService, "follow">,
    targetUser: { id: string; username: string },
    followState: "none" | "following" | "requested",
  ) {
    const [followerCount, followingCount] = await Promise.all([
      prisma.follow.count({
        where: { followingId: targetUser.id },
      }),
      prisma.follow.count({
        where: { followerId: targetUser.id },
      }),
    ]);

    const isFollowing = followState === "following";

    return {
      id: targetUser.id,
      username: targetUser.username,
      following: isFollowing,
      isFollowing,
      followState,
      followerCount: String(followerCount),
      followingCount,
      relationship: {
        viewerToActor: followState,
      },
    };
  }

  private serializeRepliedPosts(
    replies: {
      id: string;
      postId: string;
      content: string;
      mediaUrls: string[];
      likeCount: number;
      createdAt: Date;
      author?: unknown;
      post: {
        id: string;
        content: string;
        mediaUrls: string[];
        likeCount: number;
        replyCount: number;
        repostCount?: number;
        createdAt: Date;
        author?: unknown;
      };
    }[],
  ) {
    const postsById = new Map<
      string,
      {
        post: (typeof replies)[number]["post"];
        replies: Omit<(typeof replies)[number], "post">[];
      }
    >();

    for (const reply of replies) {
      const { post, ...replyWithoutPost } = reply;
      const existing = postsById.get(reply.postId);

      if (existing) {
        existing.replies.push(replyWithoutPost);
      } else {
        postsById.set(reply.postId, {
          post,
          replies: [replyWithoutPost],
        });
      }
    }

    return Array.from(postsById.values()).map(({ post, replies }) =>
      this.serializePost({
        ...post,
        replies,
      }),
    );
  }

  private serializePost(post: {
    id: string;
    content: string;
    mediaUrls: string[];
    likeCount: number;
    replyCount: number;
    repostCount?: number;
    createdAt: Date;
    author?: unknown;
    replies?: {
      id: string;
      postId: string;
      content: string;
      mediaUrls: string[];
      likeCount: number;
      createdAt: Date;
      author?: unknown;
    }[];
  }) {
    return {
      id: post.id,
      content: post.content,
      mediaUrls: post.mediaUrls,
      imageUri: post.mediaUrls[0],
      likeCount: post.likeCount,
      replyCount: post.replyCount,
      repostCount: post.repostCount ?? 0,
      createdAt: post.createdAt.toISOString(),
      timestamp: this.toRelativeTime(post.createdAt),
      ...(post.author
        ? {
            user: this.serializeThreadUser(post.author),
            author: this.serializeThreadUser(post.author),
          }
        : {}),
      ...(post.replies
        ? {
            replies: post.replies.map((reply) => this.serializeReply(reply)),
          }
        : {}),
    };
  }

  private serializeReply(reply: {
    id: string;
    postId: string;
    content: string;
    mediaUrls: string[];
    likeCount: number;
    createdAt: Date;
    author?: unknown;
  }) {
    return {
      id: reply.id,
      postId: reply.postId,
      content: reply.content,
      mediaUrls: reply.mediaUrls,
      imageUri: reply.mediaUrls[0],
      likeCount: reply.likeCount,
      replyCount: 0,
      repostCount: 0,
      createdAt: reply.createdAt.toISOString(),
      timestamp: this.toRelativeTime(reply.createdAt),
      ...(reply.author
        ? {
            user: this.serializeThreadUser(reply.author),
            author: this.serializeThreadUser(reply.author),
          }
        : {}),
    };
  }

  private serializeUser(user: {
    id: string;
    email?: string | null;
    displayName: string;
    username: string;
    avatarUrl?: string | null;
    bio?: string | null;
    followerCount?: string | null;
    profileLink?: string | null;
    isPrivate?: boolean | null;
    isVerified?: boolean | null;
    hasStory?: boolean | null;
    isStorySeen?: boolean | null;
    createdAt?: Date | string;
  }) {
    return {
      id: user.id,
      email: user.email || "",
      name: user.displayName,
      displayName: user.displayName,
      username: user.username,
      avatarUri: user.avatarUrl || undefined,
      avatarUrl: user.avatarUrl || undefined,
      bio: user.bio || "",
      followerCount: user.followerCount || "0",
      link: user.profileLink || undefined,
      profileLink: user.profileLink || undefined,
      isPrivate: user.isPrivate || false,
      isVerified: user.isVerified || false,
      hasStory: user.hasStory || false,
      isStorySeen: user.isStorySeen || false,
      createdAt:
        user.createdAt instanceof Date
          ? user.createdAt.toISOString()
          : user.createdAt,
    };
  }

  private serializeThreadUser(user: unknown) {
    const value = user as {
      id?: string;
      displayName?: string;
      username?: string;
      avatarUrl?: string | null;
      isPrivate?: boolean;
      isVerified?: boolean;
      hasStory?: boolean;
      isStorySeen?: boolean;
    };

    return {
      id: value.id,
      name: value.displayName,
      displayName: value.displayName,
      username: value.username,
      avatarUri: value.avatarUrl || undefined,
      avatarUrl: value.avatarUrl || undefined,
      isPrivate: value.isPrivate || false,
      isVerified: value.isVerified || false,
      hasStory: value.hasStory || false,
      isStorySeen: value.isStorySeen || false,
    };
  }

  private toRelativeTime(date: Date) {
    const seconds = Math.max(
      1,
      Math.floor((Date.now() - date.getTime()) / 1000),
    );
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;
    return `${Math.floor(days / 7)}w`;
  }
}
