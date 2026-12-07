import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Family, FamilyMember, User } from '../../entities/index.js';
import { FamiliesController } from './families.controller.js';
import { FamiliesService } from './families.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Family, FamilyMember, User])],
  controllers: [FamiliesController],
  providers: [FamiliesService],
})
export class FamiliesModule {}
