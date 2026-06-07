import { Module } from '@nestjs/common';
import { GenerationController } from './generation.controller';
import { GenerationService } from './generation.service';
import { PromptBuilderService } from './prompt-builder.service';
import { AiEngineService } from './ai-engine.service';
import { ValidatorService } from './validator.service';
import { EmitterService } from './emitter.service';
import { SecurityModule } from '../security/security.module';

@Module({
  imports: [SecurityModule],
  controllers: [GenerationController],
  providers: [
    GenerationService,
    PromptBuilderService,
    AiEngineService,
    ValidatorService,
    EmitterService,
  ],
  exports: [GenerationService],
})
export class GenerationModule {}
