import { Injectable, Logger } from "@nestjs/common";
import { Expo, ExpoPushMessage, ExpoPushTicket } from "expo-server-sdk";
import { User } from "../common/models";
import { PrismaService } from "../prisma/prisma.service";
import { RegisterTokenDto } from "./dto/register-token.dto";

@Injectable()
export class NotificationsService {
  private readonly expo = new Expo();
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async registerToken(dto: RegisterTokenDto, user: User) {
    return this.prisma.pushToken.upsert({
      where: {
        userId_token: {
          userId: user.id,
          token: dto.token,
        },
      },
      create: {
        userId: user.id,
        token: dto.token,
        platform: dto.platform,
      },
      update: {
        platform: dto.platform,
      },
    });
  }

  async sendActivityPush(params: {
    recipientUserId: string;
    actor: {
      username: string;
      avatarUrl?: string | null;
    };
    type: "like" | "reply";
    postId: string;
  }) {
    try {
      const tokens = await this.prisma.pushToken.findMany({
        where: { userId: params.recipientUserId },
        select: { token: true },
      });

      const messages: ExpoPushMessage[] = tokens
        .filter(({ token }) => Expo.isExpoPushToken(token))
        .map(({ token }) => ({
          to: token,
          sound: "default",
          title:
            params.type === "reply"
              ? `${params.actor.username} replied to your post`
              : `${params.actor.username} liked your post`,
          body:
            params.type === "reply"
              ? "Tap to view the reply."
              : "Tap to view the post.",
          data: {
            type: params.type,
            postId: params.postId,
            actorUsername: params.actor.username,
            actorAvatarUri: params.actor.avatarUrl ?? undefined,
          },
        }));

      const chunks = this.expo.chunkPushNotifications(messages);

      for (const chunk of chunks) {
        const tickets = await this.expo.sendPushNotificationsAsync(chunk);
        this.logger.log(`Sent ${tickets.length} push ticket(s)`);
        await this.deleteInvalidTokens(chunk, tickets);
      }
    } catch (error) {
      this.logger.error("Failed to send push notification", error);
    }
  }

  private async deleteInvalidTokens(
    messages: ExpoPushMessage[],
    tickets: ExpoPushTicket[],
  ) {
    const invalidTokens = tickets
      .map((ticket, index) => {
        const error =
          ticket.status === "error" ? ticket.details?.error : undefined;
        return error === "DeviceNotRegistered" ? messages[index].to : null;
      })
      .flat()
      .filter((token): token is string => typeof token === "string");

    if (!invalidTokens.length) {
      return;
    }

    await this.prisma.pushToken.deleteMany({
      where: { token: { in: invalidTokens } },
    });
  }
}
