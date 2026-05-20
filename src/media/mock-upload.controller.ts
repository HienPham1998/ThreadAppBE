import { Controller, Get, Param, Put, Req, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Request, Response } from "express";
import { MediaService } from "./media.service";

@ApiTags("mock-upload")
@Controller()
export class MockUploadController {
  constructor(private readonly mediaService: MediaService) {}

  @Put("mock-upload/:fileName")
  upload(@Param("fileName") fileName: string, @Req() req: Request) {
    return this.mediaService.saveMockUpload(fileName, req);
  }

  @Get("uploads/:fileName")
  async getUpload(@Param("fileName") fileName: string, @Res() res: Response) {
    const file = await this.mediaService.getMockUpload(fileName);

    res.setHeader("Content-Type", file.contentType);
    file.stream.pipe(res);
  }
}
