import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomUUID } from "crypto";
import { createReadStream, createWriteStream } from "fs";
import { mkdir, stat } from "fs/promises";
import { basename, extname, join } from "path";
import { pipeline } from "stream/promises";
import { CreateUploadUrlDto } from "./dto/create-upload-url.dto";

@Injectable()
export class MediaService {
  private readonly uploadDir = join(process.cwd(), "mock-uploads");

  constructor(private readonly config: ConfigService) {}

  createUploadUrl(dto: CreateUploadUrlDto) {
    const safeName = dto.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectKey = `${randomUUID()}-${safeName}`;
    const uploadBase = this.config.get<string>(
      "MEDIA_UPLOAD_BASE_URL",
      "http://localhost:3000/mock-upload",
    );
    const publicBase = this.config.get<string>(
      "MEDIA_PUBLIC_BASE_URL",
      "http://localhost:3000/uploads",
    );

    return {
      uploadUrl: `${uploadBase}/${objectKey}`,
      publicUrl: `${publicBase}/${objectKey}`,
      method: "PUT",
      headers: {
        "Content-Type": dto.fileType,
      },
      expiresIn: 900,
    };
  }

  async saveMockUpload(fileName: string, body: NodeJS.ReadableStream) {
    const safeName = this.validateFileName(fileName);
    const filePath = join(this.uploadDir, safeName);

    await mkdir(this.uploadDir, { recursive: true });
    await pipeline(body, createWriteStream(filePath));

    const publicBase = this.config.get<string>(
      "MEDIA_PUBLIC_BASE_URL",
      "http://localhost:3000/uploads",
    );

    return {
      publicUrl: `${publicBase}/${safeName}`,
    };
  }

  async getMockUpload(fileName: string) {
    const safeName = this.validateFileName(fileName);
    const filePath = join(this.uploadDir, safeName);

    try {
      await stat(filePath);
    } catch {
      throw new NotFoundException("Uploaded file not found");
    }

    return {
      filePath,
      contentType: this.getContentType(safeName),
      stream: createReadStream(filePath),
    };
  }

  private validateFileName(fileName: string) {
    const safeName = basename(fileName);

    if (safeName !== fileName || !/^[a-zA-Z0-9._-]+$/.test(safeName)) {
      throw new BadRequestException("Invalid file name");
    }

    return safeName;
  }

  private getContentType(fileName: string) {
    switch (extname(fileName).toLowerCase()) {
      case ".jpg":
      case ".jpeg":
        return "image/jpeg";
      case ".png":
        return "image/png";
      case ".webp":
        return "image/webp";
      case ".gif":
        return "image/gif";
      default:
        return "application/octet-stream";
    }
  }
}
