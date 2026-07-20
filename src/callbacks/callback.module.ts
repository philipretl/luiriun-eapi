import { Global, Module } from '@nestjs/common';
import { CallbackService } from './callback.service';

@Global()
@Module({
  providers: [CallbackService],
  exports: [CallbackService],
})
export class CallbackModule {}
