import { Body, Controller, Get, Patch, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../common/current-user.decorator";
import { User } from "../common/models";
import { ActivitiesService } from "./activities.service";
import { ListActivitiesDto } from "./dto/list-activities.dto";
import { ReadActivitiesDto } from "./dto/read-activities.dto";

@ApiTags("activities")
@Controller("activities")
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Get()
  list(@Query() query: ListActivitiesDto, @CurrentUser() user: User) {
    return this.activitiesService.list(query, user);
  }

  @Patch("read")
  markRead(@Body() dto: ReadActivitiesDto, @CurrentUser() user: User) {
    return this.activitiesService.markRead(dto, user);
  }
}
