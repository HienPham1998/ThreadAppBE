import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class CreateUploadUrlDto {
  @ApiProperty({ example: "avatar.jpg" })
  @IsString()
  @IsNotEmpty()
  fileName: string;

  @ApiProperty({ example: "image/jpeg" })
  @IsString()
  @IsNotEmpty()
  fileType: string;
}
