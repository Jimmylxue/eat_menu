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
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type {
  AdminCertDto,
  AdminDishItemDto,
  AdminFamilyItemDto,
  AdminIngredientDto,
  AdminOrderItemDto,
  AdminOverviewDto,
  AdminSessionDto,
  AdminShoppingOrderDto,
  AdminUserItemDto,
  AdminBatchCreateIngredientsResultDto,
  DishDetailDto,
  DishRecognitionDto,
  IngredientRecognitionDto,
} from '@eatmenu/shared';
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MAX_AGE,
} from '../../common/constants.js';
import { env } from '../../config/env.js';
import { imageMulterOptions } from '../uploads/multer.options.js';
import {
  AdminBatchAddIngredientsDto,
  AdminCreateDishDto,
  AdminCreateIngredientDto,
  AdminIngredientQueryDto,
  AdminLoginDto,
  AdminRecognizeDto,
  AdminSearchQueryDto,
  AdminUpdateIngredientDto,
} from './admin.dto.js';
import { AdminAuthGuard } from './admin.guard.js';
import { AdminService } from './admin.service.js';

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body() dto: AdminLoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminSessionDto> {
    const { username, token } = await this.adminService.login(dto);
    res.cookie(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.cookieSecure,
      maxAge: ADMIN_SESSION_MAX_AGE,
      path: '/',
    });
    return { username };
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(ADMIN_COOKIE, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: env.cookieSecure,
    });
  }

  @Get('me')
  @UseGuards(AdminAuthGuard)
  me(): AdminSessionDto {
    return { username: env.admin.username };
  }

  @Get('overview')
  @UseGuards(AdminAuthGuard)
  overview(): Promise<AdminOverviewDto> {
    return this.adminService.overview();
  }

  @Get('families')
  @UseGuards(AdminAuthGuard)
  families(): Promise<AdminFamilyItemDto[]> {
    return this.adminService.listFamilies();
  }

  @Get('users')
  @UseGuards(AdminAuthGuard)
  users(@Query() query: AdminSearchQueryDto): Promise<AdminUserItemDto[]> {
    return this.adminService.listUsers(query);
  }

  @Get('dishes')
  @UseGuards(AdminAuthGuard)
  dishes(@Query() query: AdminSearchQueryDto): Promise<AdminDishItemDto[]> {
    return this.adminService.listDishes(query);
  }

  @Post('dishes/recognize')
  @UseGuards(AdminAuthGuard)
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('photo', imageMulterOptions))
  recognizeDish(
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<DishRecognitionDto> {
    return this.adminService.recognizeDish(file);
  }

  @Post('dishes')
  @UseGuards(AdminAuthGuard)
  @HttpCode(201)
  @UseInterceptors(FileInterceptor('photo', imageMulterOptions))
  createDish(
    @Body() dto: AdminCreateDishDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<DishDetailDto> {
    return this.adminService.createDish(dto.familyId, dto, file);
  }

  @Get('orders')
  @UseGuards(AdminAuthGuard)
  orders(): Promise<AdminOrderItemDto[]> {
    return this.adminService.listOrders();
  }

  @Get('shopping-orders')
  @UseGuards(AdminAuthGuard)
  shoppingOrders(): Promise<AdminShoppingOrderDto[]> {
    return this.adminService.listShoppingOrders();
  }

  @Get('certs')
  @UseGuards(AdminAuthGuard)
  certs(): Promise<AdminCertDto[]> {
    return this.adminService.listCerts();
  }

  @Get('ingredients')
  @UseGuards(AdminAuthGuard)
  ingredients(
    @Query() query: AdminIngredientQueryDto,
  ): Promise<AdminIngredientDto[]> {
    return this.adminService.listIngredients(query);
  }

  @Post('ingredients')
  @UseGuards(AdminAuthGuard)
  @HttpCode(201)
  createIngredient(
    @Body() dto: AdminCreateIngredientDto,
  ): Promise<AdminIngredientDto> {
    return this.adminService.createIngredient(dto);
  }

  @Post('ingredients/recognize')
  @UseGuards(AdminAuthGuard)
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('photo', imageMulterOptions))
  recognizeIngredients(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: AdminRecognizeDto,
  ): Promise<IngredientRecognitionDto> {
    return this.adminService.recognizeIngredients(file, dto.familyId);
  }

  @Post('ingredients/batch')
  @UseGuards(AdminAuthGuard)
  @HttpCode(201)
  batchCreateIngredients(
    @Body() dto: AdminBatchAddIngredientsDto,
  ): Promise<AdminBatchCreateIngredientsResultDto> {
    return this.adminService.batchCreateIngredients(dto.familyId, dto.items);
  }

  @Patch('ingredients/:id')
  @UseGuards(AdminAuthGuard)
  updateIngredient(
    @Param('id') id: string,
    @Body() dto: AdminUpdateIngredientDto,
  ): Promise<AdminIngredientDto> {
    return this.adminService.updateIngredient(id, dto);
  }

  @Delete('ingredients/:id')
  @UseGuards(AdminAuthGuard)
  @HttpCode(204)
  async removeIngredient(@Param('id') id: string): Promise<void> {
    await this.adminService.removeIngredient(id);
  }
}
