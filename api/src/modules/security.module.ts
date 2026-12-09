import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FamilyMember, User } from '../entities/index.js';
import { env } from '../config/env.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { FamilyMemberGuard } from '../common/guards/family-member.guard.js';
import { FamilyOwnerGuard } from '../common/guards/family-owner.guard.js';
import { SessionRenewInterceptor } from '../common/interceptors/session-renew.interceptor.js';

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
  providers: [
    JwtAuthGuard,
    FamilyMemberGuard,
    FamilyOwnerGuard,
    { provide: APP_INTERCEPTOR, useClass: SessionRenewInterceptor },
  ],
  exports: [
    repositoryModule,
    JwtModule,
    JwtAuthGuard,
    FamilyMemberGuard,
    FamilyOwnerGuard,
  ],
})
export class SecurityModule {}
