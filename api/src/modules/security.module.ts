import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FamilyMember, User } from '../entities/index.js';
import { env } from '../config/env.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { FamilyMemberGuard } from '../common/guards/family-member.guard.js';
import { FamilyOwnerGuard } from '../common/guards/family-owner.guard.js';

const repositoryModule = TypeOrmModule.forFeature([User, FamilyMember]);

@Global()
@Module({
  imports: [
    repositoryModule,
    JwtModule.register({
      secret: env.sessionSecret,
      signOptions: { expiresIn: `${env.sessionDays}d` },
    }),
  ],
  providers: [JwtAuthGuard, FamilyMemberGuard, FamilyOwnerGuard],
  exports: [
    repositoryModule,
    JwtModule,
    JwtAuthGuard,
    FamilyMemberGuard,
    FamilyOwnerGuard,
  ],
})
export class SecurityModule {}
