import { Injectable, NotFoundException } from "@nestjs/common";
import { User } from "../common/models";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class FollowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async confirm(requestId: string, user: User) {
    const followRequest = await this.prisma.followRequest.findFirst({
      where: {
        id: requestId,
        targetId: user.id,
        status: "pending",
      },
    });

    if (!followRequest) {
      throw new NotFoundException("Follow request not found");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.follow.upsert({
        where: {
          followerId_followingId: {
            followerId: followRequest.requesterId,
            followingId: followRequest.targetId,
          },
        },
        create: {
          followerId: followRequest.requesterId,
          followingId: followRequest.targetId,
        },
        update: {},
      });

      return tx.followRequest.update({
        where: { id: followRequest.id },
        data: { status: "accepted" },
      });
    });

    return {
      followRequest: {
        id: updated.id,
        status: updated.status,
      },
      relationship: {
        actorToViewer: "following",
      },
    };
  }

  async hide(requestId: string, user: User) {
    const followRequest = await this.prisma.followRequest.findFirst({
      where: {
        id: requestId,
        targetId: user.id,
        status: "pending",
      },
    });

    if (!followRequest) {
      throw new NotFoundException("Follow request not found");
    }

    const updated = await this.prisma.followRequest.update({
      where: { id: followRequest.id },
      data: { status: "hidden" },
    });

    return {
      followRequest: {
        id: updated.id,
        status: updated.status,
      },
    };
  }
}
