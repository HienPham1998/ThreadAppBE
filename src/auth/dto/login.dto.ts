import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class LoginDto {
  @ApiProperty({ example: "mobile_user" })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({ example: "password123" })
  @IsString()
  @IsNotEmpty()
  password: string;

  @ApiProperty({ example: "expo-ios-simulator" })
  @IsString()
  @IsNotEmpty()
  deviceId: string;
}
