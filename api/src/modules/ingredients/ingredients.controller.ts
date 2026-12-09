import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { FileInterceptor } from '@nestjs/platform-express';
import type {
  BatchCreateIngredientsResultDto,
  IngredientDto,
  IngredientRecognitionDto,
} from '@eatmenu/shared';
import { CurrentMembership } from '../../common/decorators/current-membership.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { FamilyMemberGuard } from '../../common/guards/family-member.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { FamilyMember, User } from '../../entities/index.js';
import { imageMulterOptions } from '../uploads/multer.options.js';
import {
  BatchAddIngredientsDto,
  CreateIngredientDto,
  IngredientListQueryDto,
  UpdateIngredientDto,
} from './ingredients.dto.js';
import { IngredientsService } from './ingredients.service.js';

@Controller('ingredients')
@UseGuards(JwtAuthGuard, FamilyMemberGuard)
export class IngredientsController {
  constructor(private readonly ingredientsService: IngredientsService) {}

  @Get()
  list(
    @CurrentMembership() membership: FamilyMember,
    @Query() query: IngredientListQueryDto,
  ): Promise<IngredientDto[]> {
    return this.ingredientsService.list(membership.familyId, query);
  }

  @Post()
  @HttpCode(201)
  create(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Body() dto: CreateIngredientDto,
  ): Promise<IngredientDto> {
    return this.ingredientsService.create(
      membership.familyId,
      user.id,
      dto,
    );
  }

  @Post('recognize')
  @HttpCode(200)
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('photo', imageMulterOptions))
  recognize(
    @CurrentMembership() membership: FamilyMember,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<IngredientRecognitionDto> {
    return this.ingredientsService.recognize(membership.familyId, file);
  }

  @Post('batch')
  @HttpCode(201)
  batchCreate(
    @CurrentMembership() membership: FamilyMember,
    @CurrentUser() user: User,
    @Body() dto: BatchAddIngredientsDto,
  ): Promise<BatchCreateIngredientsResultDto> {
    return this.ingredientsService.batchCreate(
      membership.familyId,
      user.id,
      dto,
    );
  }

  @Patch(':id')
  update(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
    @Body() dto: UpdateIngredientDto,
  ): Promise<IngredientDto> {
    return this.ingredientsService.update(membership.familyId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @CurrentMembership() membership: FamilyMember,
    @Param('id') id: string,
  ): Promise<void> {
    await this.ingredientsService.remove(membership.familyId, id);
  }
}
