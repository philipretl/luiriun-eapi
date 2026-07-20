import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { ProvidersModule } from '../providers/providers.module';
import { ObserversModule } from '../observers/observers.module';

@Module({
  imports: [ProvidersModule, ObserversModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
