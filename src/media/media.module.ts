import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { MediaController } from "./media.controller";
import { MediaService } from "./media.service";
import { MockUploadController } from "./mock-upload.controller";

@Module({
  imports: [AuthModule],
  controllers: [MediaController, MockUploadController],
  providers: [MediaService],
})
export class MediaModule {}
