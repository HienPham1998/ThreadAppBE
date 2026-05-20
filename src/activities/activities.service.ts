import { Injectable } from "@nestjs/common";
import { ActivityType } from "@prisma/client";
import { User } from "../common/models";
import { PrismaService } from "../prisma/prisma.service";
import { ListActivitiesDto } from "./dto/list-activities.dto";
import { ReadActivitiesDto } from "./dto/read-activities.dto";

type FollowState = "none" | "following" | "requested" | "blocked" | "self";
type ActivityAction =
  | "follow"
  | "unfollow"
  | "requested"
  | "confirm_follow_request"
  | "hide_follow_request"
  | "open_profile"
  | "open_thread";

type Relationship = {
  viewerToActor: FollowState;
  actorToViewer: FollowState;
};

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListActivitiesDto, user: User) {
    const activityTypes = this.getActivityTypes(query.filter);
    const activities = await this.prisma.activity.findMany({
      where: {
        userId: user.id,
        ...(activityTypes ? { type: { in: activityTypes } } : {}),
      },
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      take: query.limit + 1,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: {
        actor: true,
        followRequest: true,
      },
    });

    const slice = activities.slice(0, query.limit);
    const relationships = await this.getRelationships(
      user.id,
      slice.map((activity) => activity.actorId),
    );

    return {
      items: slice.map((activity) =>
        this.serializeActivity(activity, relationships.get(activity.actorId)),
      ),
      nextCursor: activities.length > query.limit ? slice.at(-1)?.id : null,
    };
  }

  async markRead(dto: ReadActivitiesDto, user: User) {
    const result = await this.prisma.activity.updateMany({
      where: {
        id: { in: dto.activityIds },
        userId: user.id,
        isRead: false,
      },
      data: { isRead: true },
    });

    return {
      success: true,
      updated: result.count,
    };
  }

  private getActivityTypes(
    filter: ListActivitiesDto["filter"],
  ): ActivityType[] | null {
    if (filter === "replies") return ["reply"];
    if (filter === "mentions") return ["mention"];
    if (filter === "verified") return ["verified"];
    return null;
  }

  private async getRelationships(viewerId: string, actorIds: string[]) {
    const uniqueActorIds = Array.from(new Set(actorIds));
    const relationships = new Map<string, Relationship>();

    for (const actorId of uniqueActorIds) {
      relationships.set(actorId, {
        viewerToActor: actorId === viewerId ? "self" : "none",
        actorToViewer: actorId === viewerId ? "self" : "none",
      });
    }

    if (!uniqueActorIds.length) {
      return relationships;
    }

    const [follows, followRequests] = await Promise.all([
      this.prisma.follow.findMany({
        where: {
          OR: [
            { followerId: viewerId, followingId: { in: uniqueActorIds } },
            { followerId: { in: uniqueActorIds }, followingId: viewerId },
          ],
        },
        select: {
          followerId: true,
          followingId: true,
        },
      }),
      this.prisma.followRequest.findMany({
        where: {
          status: "pending",
          OR: [
            { requesterId: viewerId, targetId: { in: uniqueActorIds } },
            { requesterId: { in: uniqueActorIds }, targetId: viewerId },
          ],
        },
        select: {
          requesterId: true,
          targetId: true,
        },
      }),
    ]);

    for (const follow of follows) {
      if (follow.followerId === viewerId) {
        const relationship = relationships.get(follow.followingId);
        if (relationship) relationship.viewerToActor = "following";
      }
      if (follow.followingId === viewerId) {
        const relationship = relationships.get(follow.followerId);
        if (relationship) relationship.actorToViewer = "following";
      }
    }

    for (const request of followRequests) {
      if (request.requesterId === viewerId) {
        const relationship = relationships.get(request.targetId);
        if (
          relationship &&
          relationship.viewerToActor !== "self" &&
          relationship.viewerToActor !== "following"
        ) {
          relationship.viewerToActor = "requested";
        }
      }
      if (request.targetId === viewerId) {
        const relationship = relationships.get(request.requesterId);
        if (
          relationship &&
          relationship.actorToViewer !== "self" &&
          relationship.actorToViewer !== "following"
        ) {
          relationship.actorToViewer = "requested";
        }
      }
    }

    return relationships;
  }

  private serializeActivity(activity: any, relationship?: Relationship) {
    const type = activity.type === "follow" ? "followed_you" : activity.type;
    const resolvedRelationship = relationship ?? {
      viewerToActor: "none" as const,
      actorToViewer: "none" as const,
    };

    return {
      id: activity.id,
      type,
      createdAt: activity.createdAt.toISOString(),
      actor: {
        id: activity.actor.id,
        username: activity.actor.username,
        displayName: activity.actor.displayName,
        avatarUrl: activity.actor.avatarUrl || undefined,
        isPrivate: activity.actor.isPrivate || false,
        isVerified: activity.actor.isVerified || false,
      },
      text: this.getActivityText(type),
      ...(activity.targetPostId
        ? {
            target: {
              type: "thread" as const,
              id: activity.targetPostId,
            },
          }
        : {}),
      relationship: resolvedRelationship,
      ...(activity.followRequest
        ? {
            followRequest: {
              id: activity.followRequest.id,
              status: activity.followRequest.status,
            },
          }
        : {}),
      actions: this.getActions(type, resolvedRelationship, activity),
    };
  }

  private getActivityText(type: string) {
    if (type === "followed_you") return "Followed you";
    if (type === "follow_request") return "Follow Request";
    if (type === "reply") return "Replied to your thread";
    if (type === "mention") return "Mentioned you";
    if (type === "verified") return "Verified";
    if (type === "like") return "Liked your thread";
    return "Activity";
  }

  private getActions(
    type: string,
    relationship: Relationship,
    activity: any,
  ): ActivityAction[] {
    const actions: ActivityAction[] = [];

    if (
      type === "follow_request" &&
      activity.followRequest?.status === "pending"
    ) {
      actions.push("confirm_follow_request", "hide_follow_request");
    }

    if (type === "followed_you") {
      if (relationship.viewerToActor === "none") actions.push("follow");
      if (relationship.viewerToActor === "following") actions.push("unfollow");
      if (relationship.viewerToActor === "requested") actions.push("requested");
    }

    if (activity.targetPostId) {
      actions.push("open_thread");
    }

    actions.push("open_profile");
    return actions;
  }
}
