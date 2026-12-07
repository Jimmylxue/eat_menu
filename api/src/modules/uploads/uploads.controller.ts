import {
  Controller,
  ForbiddenException,
  Get,
  Param,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentMembership } from '../../common/decorators/current-membership.decorator.js';
import { FamilyMemberGuard } from '../../common/guards/family-member.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { FamilyMember } from '../../entities/index.js';
import { UploadsService } from './uploads.service.js';

@Controller('images')
@UseGuards(JwtAuthGuard, FamilyMemberGuard)
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Get(':familyId/:filename')
  async getImage(
    @CurrentMembership() membership: FamilyMember,
    @Param('familyId') familyId: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ): Promise<void> {
    if (membership.familyId !== familyId) {
      throw new ForbiddenException('无权查看这张图片');
    }

    const filePath = await this.uploadsService.getImageFile(
      familyId,
      filename,
    );
    res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
    res.sendFile(filePath);
  }
}
