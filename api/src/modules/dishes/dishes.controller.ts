import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type {
  DishDetailDto,
  DishDto,
  DishRecognitionDto,
} from '@eatmenu/shared';
import { CurrentMembership } from '../../common/decorators/current-membership.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { FamilyMemberGuard } from '../../common/guards/family-member.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { FamilyMember, User } from '../../entities/index.js';
import { imageMulterOptions } from '../uploads/multer.options.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { DishesService } from './dishes.service.js';
import {
  CookDishDto,
  DishFormDto,
  DishListQueryDto,
  RandomDishesQueryDto,
} from './dishes.dto.js';

@Controller('dishes')
@UseGuards(JwtAuthGuard, FamilyMemberGuard)
export class DishesController {
  constructor(
    private readonly dishesService: DishesService,
    private readonly uploadsService: UploadsService,
  ) {}

  @Get()
  list(
    @CurrentMembership() membership: FamilyMember,
    @Query() query: DishListQueryDto,
  ): Promise<DishDto[]> {
    return this.dishesService.list(membership.familyId, query);
  }

  @Get('random')
  random(
    @CurrentMembership() membership: FamilyMember,
    @Query() query: RandomDishesQueryDto,
  ): Promise<DishDto[]> {
    return this.dishesService.random(membership.familyId, query);
  }

  @Get(':id')
  detail(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
  ): Promise<DishDetailDto> {
    return this.dishesService.getDetail(membership.familyId, id);
  }

  @Post('recognize')
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('photo', imageMulterOptions))
  recognize(
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<DishRecognitionDto> {
    return this.dishesService.recognizeDish(file);
  }

  @Post()
  @UseInterceptors(FileInterceptor('photo', imageMulterOptions))
  async create(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Body() dto: DishFormDto,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<DishDetailDto> {
    const imagePath = file
      ? await this.uploadsService.saveDishImage(file, membership.familyId)
      : null;

    try {
      return await this.dishesService.create(
        membership.familyId,
        user.id,
        dto,
        imagePath,
      );
    } catch (error) {
      await this.uploadsService.removeImage(imagePath);
      throw error;
    }
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('photo', imageMulterOptions))
  async update(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: DishFormDto,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<DishDetailDto> {
    const oldImagePath = await this.dishesService.getImagePath(
      membership.familyId,
      id,
    );

    let newImagePath: string | null | undefined;
    if (file) {
      newImagePath = await this.uploadsService.saveDishImage(
        file,
        membership.familyId,
      );
    } else if (dto.removeImage) {
      newImagePath = null;
    }

    try {
      const result = await this.dishesService.update(
        membership.familyId,
        user.id,
        id,
        dto,
        newImagePath,
      );
      if (oldImagePath && oldImagePath !== newImagePath) {
        await this.uploadsService.removeImage(oldImagePath);
      }
      return result;
    } catch (error) {
      if (newImagePath) {
        await this.uploadsService.removeImage(newImagePath);
      }
      throw error;
    }
  }

  @Post(':id/cook')
  cook(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: CookDishDto,
  ): Promise<DishDetailDto> {
    return this.dishesService.cook(
      membership.familyId,
      user.id,
      id,
      dto.cookedOn,
    );
  }

  @Delete(':id')
  archive(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
  ): Promise<DishDetailDto> {
    return this.dishesService.archive(membership.familyId, id);
  }

  @Patch(':id/restore')
  restore(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
  ): Promise<DishDetailDto> {
    return this.dishesService.restore(membership.familyId, id);
  }
}
