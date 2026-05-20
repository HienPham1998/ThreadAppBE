import { ApiProperty } from "@nestjs/swagger";
import { IsIn, IsNotEmpty, IsString } from "class-validator";
import { Platform } from "../../common/models";

export class RegisterTokenDto {
  @ApiProperty({ example: "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]" })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ example: "ios", enum: ["ios", "android"] })
  @IsIn(["ios", "android"])
  platform: Platform;
}
