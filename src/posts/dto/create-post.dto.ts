import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from "class-validator";

export class CreatePostDto {
  @ApiProperty({
    example: "Hello from Expo mobile app",
    maxLength: 500,
  })
  @IsString()
  @MaxLength(500)
  content: string;

  @ApiPropertyOptional({
    example: ["https://picsum.photos/seed/thread-post/900/600"],
    type: [String],
    maxItems: 4,
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  @IsUrl({}, { each: true })
  mediaUrls: string[] = [];
}
