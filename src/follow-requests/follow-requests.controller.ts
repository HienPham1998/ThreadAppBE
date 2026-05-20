import { Controller, Delete, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../common/current-user.decorator";
import { User } from "../common/models";
import { FollowRequestsService } from "./follow-requests.service";

@ApiTags("follow-requests")
@Controller("follow-requests")
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class FollowRequestsController {
  constructor(private readonly followRequestsService: FollowRequestsService) {}

  @Post(":requestId/confirm")
  confirm(@Param("requestId") requestId: string, @CurrentUser() user: User) {
    return this.followRequestsService.confirm(requestId, user);
  }

  @Post(":requestId/hide")
  hide(@Param("requestId") requestId: string, @CurrentUser() user: User) {
    return this.followRequestsService.hide(requestId, user);
  }

  @Delete(":requestId")
  delete(@Param("requestId") requestId: string, @CurrentUser() user: User) {
    return this.followRequestsService.hide(requestId, user);
  }
}
