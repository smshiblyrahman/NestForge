import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GenerationModule } from './generation/generation.module';
import { SecurityModule } from './security/security.module';
import { HistoryModule } from './history/history.module';
import { HistoryEntry } from './history/history.entity';

@Module({
  imports: [
    // Rate limiting — 10 requests per 60 seconds per IP
    ThrottlerModule.forRoot([
      {
        ttl: parseInt(process.env.THROTTLE_TTL || '60') * 1000,
        limit: parseInt(process.env.THROTTLE_LIMIT || '10'),
      },
    ]),

    // SQLite database (switchable to Postgres via DATABASE_URL)
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: process.env.DATABASE_URL || './nestforge.sqlite',
      entities: [HistoryEntry],
      synchronize: process.env.NODE_ENV !== 'production',
      logging: process.env.NODE_ENV === 'development',
    }),

    GenerationModule,
    SecurityModule,
    HistoryModule,
  ],
})
export class AppModule {}
