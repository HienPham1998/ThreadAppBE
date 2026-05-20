import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export type ActivityFilter = "all" | "replies" | "mentions" | "verified";

export class ListActivitiesDto {
  @ApiPropertyOptional({
    enum: ["all", "replies", "mentions", "verified"],
    default: "all",
  })
  @IsOptional()
  @IsIn(["all", "replies", "mentions", "verified"])
  filter: ActivityFilter = "all";

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}
