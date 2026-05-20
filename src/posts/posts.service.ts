import { Injectable, NotFoundException } from "@nestjs/common";
import { User } from "../common/models";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreatePostDto } from "./dto/create-post.dto";
import { CreateReplyDto } from "./dto/create-reply.dto";
import { GetPostsQueryDto } from "./dto/get-posts-query.dto";

type ActivityPushParams = {
  recipientUserId: string;
  actor: {
    username: string;
    avatarUrl?: string | null;
  };
  type: "like" | "reply";
  postId: string;
};

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getFeed(query: GetPostsQueryDto, viewer?: User) {
    const cursorPost = query.lastId
      ? await this.prisma.post.findUnique({
          where: { id: query.lastId },
          select: { id: true },
        })
      : null;

    const posts = await this.prisma.post.findMany({
      ...(cursorPost ? { cursor: { id: cursorPost.id }, skip: 1 } : {}),
      take: query.limit + 1,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: {
        author: this.getAuthorInclude(viewer),
        replies: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          take: 3,
          include: {
            author: this.getAuthorInclude(viewer),
            likes: viewer
              ? {
                  where: { userId: viewer.id },
                  select: { id: true },
                }
              : false,
          },
        },
        likes: viewer
          ? {
              where: { userId: viewer.id },
              select: { id: true },
            }
          : false,
      },
    });
    const slice = posts.slice(0, query.limit);

    return {
      data: slice.map((post) => this.serializePost(post)),
      metadata: {
        hasNextPage: posts.length > query.limit,
        nextCursor: slice.at(-1)?.id ?? null,
      },
    };
  }

  async toggleLike(targetId: string, user: User) {
    const result = await this.prisma.$transaction(async (tx) => {
      const post = await tx.post.findUnique({
        where: { id: targetId },
        select: { id: true, authorId: true },
      });
      if (post) {
        return this.togglePostLike(tx, post.id, post.authorId, user);
      }

      const reply = await tx.reply.findUnique({
        where: { id: targetId },
        select: { id: true, postId: true, authorId: true },
      });
      if (reply) {
        return this.toggleReplyLike(
          tx,
          reply.id,
          reply.postId,
          reply.authorId,
          user,
        );
      }

      throw new NotFoundException("Post or reply not found");
    });

    this.sendActivityPush(result.push);

    return result.data;
  }

  private async togglePostLike(
    tx: any,
    postId: string,
    authorId: string,
    user: User,
  ) {
    const existingLike = await tx.like.findUnique({
      where: {
        postId_userId: {
          postId,
          userId: user.id,
        },
      },
    });

    if (existingLike) {
      await tx.like.delete({ where: { id: existingLike.id } });
      const updatedPost = await tx.post.update({
        where: { id: postId },
        data: { likeCount: { decrement: 1 } },
        select: { likeCount: true },
      });

      return {
        data: {
          id: postId,
          targetType: "post",
          liked: false,
          isLiked: false,
          likeCount: Math.max(updatedPost.likeCount, 0),
        },
        push: null,
      };
    }

    await tx.like.create({
      data: {
        postId,
        userId: user.id,
      },
    });
    const updatedPost = await tx.post.update({
      where: { id: postId },
      data: { likeCount: { increment: 1 } },
      select: { likeCount: true },
    });

    const push =
      authorId !== user.id
        ? {
            recipientUserId: authorId,
            actor: {
              username: user.username,
              avatarUrl: user.avatarUrl,
            },
            type: "like" as const,
            postId,
          }
        : null;

    if (push) {
      await tx.activity.create({
        data: {
          userId: authorId,
          actorId: user.id,
          type: "like",
          targetPostId: postId,
        },
      });
    }

    return {
      data: {
        id: postId,
        targetType: "post",
        liked: true,
        isLiked: true,
        likeCount: updatedPost.likeCount,
      },
      push,
    };
  }

  private async toggleReplyLike(
    tx: any,
    replyId: string,
    postId: string,
    authorId: string,
    user: User,
  ) {
    const existingLike = await tx.replyLike.findUnique({
      where: {
        replyId_userId: {
          replyId,
          userId: user.id,
        },
      },
    });

    if (existingLike) {
      await tx.replyLike.delete({ where: { id: existingLike.id } });
      const updatedReply = await tx.reply.update({
        where: { id: replyId },
        data: { likeCount: { decrement: 1 } },
        select: { likeCount: true },
      });

      return {
        data: {
          id: replyId,
          postId,
          targetType: "reply",
          liked: false,
          isLiked: false,
          likeCount: Math.max(updatedReply.likeCount, 0),
        },
        push: null,
      };
    }

    await tx.replyLike.create({
      data: {
        replyId,
        userId: user.id,
      },
    });
    const updatedReply = await tx.reply.update({
      where: { id: replyId },
      data: { likeCount: { increment: 1 } },
      select: { likeCount: true },
    });

    const push =
      authorId !== user.id
        ? {
            recipientUserId: authorId,
            actor: {
              username: user.username,
              avatarUrl: user.avatarUrl,
            },
            type: "like" as const,
            postId,
          }
        : null;

    if (push) {
      await tx.activity.create({
        data: {
          userId: authorId,
          actorId: user.id,
          type: "like",
          targetPostId: postId,
        },
      });
    }

    return {
      data: {
        id: replyId,
        postId,
        targetType: "reply",
        liked: true,
        isLiked: true,
        likeCount: updatedReply.likeCount,
      },
      push,
    };
  }

  async getPostDetail(postId: string, viewer?: User) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: this.getAuthorInclude(viewer),
        replies: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          take: 3,
          include: {
            author: this.getAuthorInclude(viewer),
            likes: viewer
              ? {
                  where: { userId: viewer.id },
                  select: { id: true },
                }
              : false,
          },
        },
        likes: viewer
          ? {
              where: { userId: viewer.id },
              select: { id: true },
            }
          : false,
      },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    return this.serializePost(post);
  }

  async getReplies(postId: string, query: GetPostsQueryDto, viewer?: User) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException("Post not found");
    }

    const replies = await this.prisma.reply.findMany({
      where: { postId },
      skip: (query.page - 1) * query.limit,
      take: query.limit + 1,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: {
        author: this.getAuthorInclude(viewer),
        likes: viewer
          ? {
              where: { userId: viewer.id },
              select: { id: true },
            }
          : false,
      },
    });
    const slice = replies.slice(0, query.limit);

    return {
      data: slice.map((reply) => this.serializeReply(reply)),
      metadata: {
        hasNextPage: replies.length > query.limit,
      },
    };
  }

  async createReply(postId: string, dto: CreateReplyDto, user: User) {
    const result = await this.prisma.$transaction(async (tx) => {
      const post = await tx.post.findUnique({
        where: { id: postId },
        select: { id: true, authorId: true },
      });
      if (!post) {
        throw new NotFoundException("Post not found");
      }

      const createdReply = await tx.reply.create({
        data: {
          postId,
          authorId: user.id,
          content: dto.content,
          mediaUrls: dto.mediaUrls || [],
        },
        include: {
          author: this.getAuthorInclude(user),
          likes: { where: { userId: user.id }, select: { id: true } },
        },
      });

      await tx.post.update({
        where: { id: postId },
        data: { replyCount: { increment: 1 } },
      });

      const push =
        post.authorId !== user.id
          ? {
              recipientUserId: post.authorId,
              actor: {
                username: user.username,
                avatarUrl: user.avatarUrl,
              },
              type: "reply" as const,
              postId: post.id,
            }
          : null;

      if (push) {
        await tx.activity.create({
          data: {
            userId: post.authorId,
            actorId: user.id,
            type: "reply",
            targetPostId: post.id,
          },
        });
      }

      return { data: createdReply, push };
    });

    this.sendActivityPush(result.push);

    return this.serializeReply(result.data);
  }

  async createPost(dto: CreatePostDto, user: User) {
    const post = await this.prisma.post.create({
      data: {
        authorId: user.id,
        content: dto.content,
        mediaUrls: dto.mediaUrls || [],
      },
      include: {
        author: this.getAuthorInclude(user),
        likes: {
          where: { userId: user.id },
          select: { id: true },
        },
      },
    });

    return this.serializePost(post);
  }

  private serializePost(post: {
    id: string;
    content: string;
    mediaUrls: string[];
    likeCount: number;
    replyCount: number;
    repostCount?: number;
    createdAt: Date;
    author: unknown;
    replies?: {
      id: string;
      postId: string;
      content: string;
      mediaUrls: string[];
      likeCount: number;
      createdAt: Date;
      author: unknown;
      likes?: { id: string }[];
    }[];
    likes?: { id: string }[];
  }) {
    return {
      id: post.id,
      content: post.content,
      mediaUrls: post.mediaUrls,
      imageUri: post.mediaUrls[0],
      likeCount: post.likeCount,
      replyCount: post.replyCount,
      repostCount: post.repostCount ?? 0,
      liked: Boolean(post.likes?.length),
      isLiked: Boolean(post.likes?.length),
      createdAt: post.createdAt.toISOString(),
      timestamp: this.toRelativeTime(post.createdAt),
      user: this.serializeThreadUser(post.author),
      author: this.serializeThreadUser(post.author),
      replies: post.replies?.map((reply) => this.serializeReply(reply)) ?? [],
    };
  }

  private serializeReply(reply: {
    id: string;
    postId: string;
    content: string;
    mediaUrls: string[];
    likeCount: number;
    createdAt: Date;
    author: unknown;
    likes?: { id: string }[];
  }) {
    return {
      id: reply.id,
      postId: reply.postId,
      content: reply.content,
      mediaUrls: reply.mediaUrls,
      imageUri: reply.mediaUrls[0],
      createdAt: reply.createdAt.toISOString(),
      timestamp: this.toRelativeTime(reply.createdAt),
      user: this.serializeThreadUser(reply.author),
      author: this.serializeThreadUser(reply.author),
      likeCount: reply.likeCount,
      liked: Boolean(reply.likes?.length),
      isLiked: Boolean(reply.likes?.length),
      replyCount: 0,
      repostCount: 0,
    };
  }

  private getAuthorInclude(viewer?: User) {
    return {
      include: {
        followers: viewer
          ? {
              where: { followerId: viewer.id },
              select: { id: true },
            }
          : false,
      },
    };
  }

  private serializeThreadUser(user: unknown) {
    const value = user as {
      id?: string;
      displayName?: string;
      username?: string;
      avatarUrl?: string | null;
      isVerified?: boolean;
      hasStory?: boolean;
      isStorySeen?: boolean;
      followers?: { id: string }[];
    };

    return {
      id: value.id,
      name: value.displayName,
      displayName: value.displayName,
      username: value.username,
      avatarUri: value.avatarUrl || undefined,
      avatarUrl: value.avatarUrl || undefined,
      isVerified: value.isVerified || false,
      hasStory: value.hasStory || false,
      isStorySeen: value.isStorySeen || false,
      isFollowing: Boolean(value.followers?.length),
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

  private sendActivityPush(params: ActivityPushParams | null) {
    if (!params) {
      return;
    }

    void this.notificationsService.sendActivityPush(params);
  }
}
