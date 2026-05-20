import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { User } from "../common/models";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";

const scryptAsync = promisify(scrypt);

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto: RegisterDto) {
    const username = this.normalizeUsername(dto.username);
    const existingUser = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException("Username is already taken");
    }

    const user = await this.prisma.user.create({
      data: {
        username,
        displayName: dto.displayName?.trim() || username,
        passwordHash: await this.hashPassword(dto.password),
      },
    });

    return this.createSession(this.serializeUser(user), dto.deviceId);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { username: this.normalizeUsername(dto.username) },
    });
    if (
      !user ||
      !(await this.verifyPassword(dto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException("Invalid username or password");
    }

    return this.createSession(this.serializeUser(user), dto.deviceId);
  }

  async refresh(refreshToken: string) {
    const session = await this.prisma.session.findUnique({
      where: { refreshToken },
    });
    if (!session) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const updated = await this.prisma.session.update({
      where: { refreshToken },
      data: { accessToken: this.createToken() },
    });

    return {
      accessToken: updated.accessToken,
      refreshToken: updated.refreshToken,
    };
  }

  async logout(refreshToken: string) {
    await this.prisma.session.deleteMany({
      where: { refreshToken },
    });
    return { success: true };
  }

  async getUserByAccessToken(accessToken: string): Promise<User> {
    const session = await this.prisma.session.findUnique({
      where: { accessToken },
      include: { user: true },
    });
    if (!session?.user) {
      throw new UnauthorizedException("Invalid access token");
    }
    return this.serializeUser(session.user);
  }

  private async createSession(user: User, deviceId: string) {
    const accessToken = this.createToken();
    const refreshToken = this.createToken();

    await this.prisma.session.create({
      data: {
        accessToken,
        refreshToken,
        userId: user.id,
        deviceId,
      },
    });

    return {
      accessToken,
      refreshToken,
      user,
    };
  }

  private normalizeUsername(username: string): string {
    return username.trim().toLowerCase();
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
    createdAt?: Date;
  }): User {
    return {
      id: user.id,
      email: user.email || "",
      displayName: user.displayName,
      username: user.username,
      avatarUrl: user.avatarUrl || undefined,
      bio: user.bio || "",
      followerCount: user.followerCount || "0",
      profileLink: user.profileLink || undefined,
      isPrivate: user.isPrivate || false,
      isVerified: user.isVerified || false,
      hasStory: user.hasStory || false,
      isStorySeen: user.isStorySeen || false,
      createdAt: user.createdAt?.toISOString() || new Date().toISOString(),
    };
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString("hex");
    const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
    return `${salt}:${derivedKey.toString("hex")}`;
  }

  private async verifyPassword(
    password: string,
    passwordHash: string,
  ): Promise<boolean> {
    const [salt, storedKey] = passwordHash.split(":");
    if (!salt || !storedKey) {
      return false;
    }

    const storedBuffer = Buffer.from(storedKey, "hex");
    const derivedKey = (await scryptAsync(
      password,
      salt,
      storedBuffer.length,
    )) as Buffer;

    return (
      storedBuffer.length === derivedKey.length &&
      timingSafeEqual(storedBuffer, derivedKey)
    );
  }

  private createToken(): string {
    return randomUUID().replace(/-/g, "");
  }
}
