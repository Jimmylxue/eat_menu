import { Transform } from 'class-transformer';
import { IsString, Length, Matches } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateFamilyDto {
  @Transform(trim)
  @IsString()
  @Length(1, 40, { message: '家庭名称需为 1-40 个字符' })
  name: string;
}

export class JoinFamilyDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Length(8, 8, { message: '邀请码为 8 位' })
  inviteCode: string;
}

export class UpdateFamilyDto {
  @Transform(trim)
  @IsString()
  @Length(1, 40, { message: '家庭名称需为 1-40 个字符' })
  name: string;
}

export class ResetMemberPasswordDto {
  @IsString()
  @Length(6, 72, { message: '新密码需为 6-72 位' })
  newPassword: string;
}
