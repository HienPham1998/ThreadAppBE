import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AuthGuard } from "../auth/auth.guard";
import { OptionalAuthGuard } from "../auth/optional-auth.guard";
import { CurrentUser } from "../common/current-user.decorator";
import { User } from "../common/models";
import { SearchUsersQueryDto } from "./dto/search-users-query.dto";
import { UpdateMeDto } from "./dto/update-me.dto";
import { UsersService } from "./users.service";

@ApiTags("users")
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  me(@CurrentUser() user: User) {
    return this.usersService.me(user);
  }

  @Patch("me")
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  updateMe(@Body() dto: UpdateMeDto, @CurrentUser() user: User) {
    return this.usersService.updateMe(dto, user);
  }

  @Get("search")
  @UseGuards(OptionalAuthGuard)
  searchUsers(
    @Query() query: SearchUsersQueryDto,
    @CurrentUser() viewer?: User,
  ) {
    return this.usersService.searchUsers(query, viewer);
  }

  @Get(":username")
  @UseGuards(OptionalAuthGuard)
  getByUsername(
    @Param("username") username: string,
    @CurrentUser() viewer?: User,
  ) {
    return this.usersService.getByUsername(username, viewer);
  }

  @Post([":target/follow", ":target/f"])
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  follow(@Param("target") target: string, @CurrentUser() user: User) {
    return this.usersService.follow(target, user);
  }

  @Delete([":target/follow", ":target/f"])
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  unfollow(@Param("target") target: string, @CurrentUser() user: User) {
    return this.usersService.unfollow(target, user);
  }

  @Post([":target/follow/toggle", ":target/f/toggle"])
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  toggleFollow(@Param("target") target: string, @CurrentUser() user: User) {
    return this.usersService.toggleFollow(target, user);
  }

  @Get(":username/followers")
  getFollowers(@Param("username") username: string) {
    return this.usersService.getFollowers(username);
  }

  @Get(":username/following")
  getFollowing(@Param("username") username: string) {
    return this.usersService.getFollowing(username);
  }
}
