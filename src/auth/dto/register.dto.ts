import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

export class RegisterDto {
  @ApiProperty({ example: "mobile_user", maxLength: 24 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(24)
  @Matches(/^[a-zA-Z0-9_]+$/)
  username: string;

  @ApiProperty({ example: "password123", minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ example: "Mobile User" })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  displayName?: string;

  @ApiProperty({ example: "expo-ios-simulator" })
  @IsString()
  @IsNotEmpty()
  deviceId: string;
}
