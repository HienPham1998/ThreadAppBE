import { ApiProperty } from "@nestjs/swagger";
import { ArrayNotEmpty, IsArray, IsString } from "class-validator";

export class ReadActivitiesDto {
  @ApiProperty({
    example: ["paste-activity-id-here"],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  activityIds: string[];
}
