import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AuthGuard } from "../auth/auth.guard";
import { OptionalAuthGuard } from "../auth/optional-auth.guard";
import { CurrentUser } from "../common/current-user.decorator";
import { User } from "../common/models";
import { CreatePostDto } from "./dto/create-post.dto";
import { CreateReplyDto } from "./dto/create-reply.dto";
import { GetPostsQueryDto } from "./dto/get-posts-query.dto";
import { PostsService } from "./posts.service";

@ApiTags("posts")
@Controller("posts")
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  getFeed(@Query() query: GetPostsQueryDto, @CurrentUser() viewer?: User) {
    return this.postsService.getFeed(query, viewer);
  }

  @Post(":id/like")
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  toggleLike(@Param("id") id: string, @CurrentUser() user: User) {
    return this.postsService.toggleLike(id, user);
  }

  @Get(":id")
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  getPostDetail(@Param("id") id: string, @CurrentUser() viewer?: User) {
    return this.postsService.getPostDetail(id, viewer);
  }

  @Get(":id/replies")
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  getReplies(
    @Param("id") id: string,
    @Query() query: GetPostsQueryDto,
    @CurrentUser() viewer?: User,
  ) {
    return this.postsService.getReplies(id, query, viewer);
  }

  @Post(":id/replies")
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  createReply(
    @Param("id") id: string,
    @Body() dto: CreateReplyDto,
    @CurrentUser() user: User,
  ) {
    return this.postsService.createReply(id, dto, user);
  }

  @Post()
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  createPost(@Body() dto: CreatePostDto, @CurrentUser() user: User) {
    return this.postsService.createPost(dto, user);
  }
}
