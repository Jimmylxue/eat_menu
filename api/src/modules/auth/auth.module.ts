import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FamilyMember, User } from '../../entities/index.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, FamilyMember])],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
