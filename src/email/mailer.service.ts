import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { MailConfig } from '../config/configuration';

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Email transport over SMTP. In development it points to Mailpit
 * (SMTP on 1025, UI at http://localhost:8025). In production it is configured
 * with a real SMTP via environment variables.
 */
@Injectable()
export class MailerService implements OnModuleInit {
  private readonly logger = new Logger(MailerService.name);
  private transporter!: nodemailer.Transporter;
  private mail!: MailConfig;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    this.mail = this.config.getOrThrow<MailConfig>('mail');
    this.transporter = nodemailer.createTransport({
      host: this.mail.host,
      port: this.mail.port,
      secure: this.mail.secure,
      auth: this.mail.user
        ? { user: this.mail.user, pass: this.mail.pass }
        : undefined,
    });
  }

  async send(input: SendMailInput): Promise<void> {
    const from = `"${this.mail.fromName}" <${this.mail.from}>`;
    await this.transporter.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    this.logger.log(`Email enviado a ${input.to}: "${input.subject}"`);
  }
}
