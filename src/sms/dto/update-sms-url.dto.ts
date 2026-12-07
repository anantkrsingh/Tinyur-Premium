import { IsOptional, IsString, IsUrl, Matches } from 'class-validator';

export class UpdateSmsUrlDto {
  @IsOptional()
  @IsUrl({ require_protocol: true })
  originalUrl?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-zA-Z0-9_-]{2,20}$/, {
    message:
      'prefix must be 2-20 characters (letters, numbers, hyphens, or underscores)',
  })
  prefix?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-zA-Z0-9_-]{2,30}$/, {
    message:
      'customAlias must be 2-30 characters (letters, numbers, hyphens, or underscores)',
  })
  customAlias?: string;

  @IsOptional()
  @IsString()
  domainId?: string;
}
