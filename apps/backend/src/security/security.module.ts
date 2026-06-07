import { Module } from '@nestjs/common';
import { SecurityReviewerService } from './security-reviewer.service';

@Module({
  providers: [SecurityReviewerService],
  exports: [SecurityReviewerService],
})
export class SecurityModule {}
