import { Global, Module } from '@nestjs/common';
import { MailerService } from './mailer.service';

/**
 * Email module. Global so that any observer/service can inject MailerService
 * without re-importing.
 */
@Global()
@Module({
  providers: [MailerService],
  exports: [MailerService],
})
export class EmailModule {}
