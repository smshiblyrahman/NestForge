import { IsString, IsNotEmpty, IsOptional, IsIn, IsBoolean, MinLength, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateRequestDto {
  @ApiProperty({
    description: 'Plain-English specification for the NestJS module to generate',
    example: 'create a user authentication module with JWT, refresh tokens, and role-based guards',
    minLength: 10,
    maxLength: 2000,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Spec must be at least 10 characters' })
  @MaxLength(2000, { message: 'Spec must not exceed 2000 characters' })
  spec: string;

  @ApiPropertyOptional({
    description: 'Output format: stream (SSE) or zip (download buffer)',
    enum: ['stream', 'zip'],
    default: 'stream',
  })
  @IsOptional()
  @IsIn(['stream', 'zip'])
  outputFormat?: 'stream' | 'zip' = 'stream';

  @ApiPropertyOptional({
    description: 'Whether to include Jest unit tests in the generated module',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  includeTests?: boolean = true;

  @ApiPropertyOptional({
    description: 'Whether to include a security review pass on the generated code',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  includeSecurityReview?: boolean = true;
}
