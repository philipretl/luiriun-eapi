import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { signPayload } from '../common/http/hmac-signature.util';

export interface InvoiceCallbackPayload {
  invoiceId: string;
  referenceCode: string;
  status: string;
  provider: string;
  providerBillNumber?: string | null;
  cufe?: string | null;
  publicUrl?: string | null;
  pdfUrl?: string | null;
  errorMessage?: string | null;
}

/**
 * Notifies luriun-api of the issuance result, signing the body with
 * HMAC-SHA256 (X-Signature header). The receiver verifies the signature before
 * trusting the payload. Does not throw: logs the failure and lets the processor
 * decide (the invoice status has already been persisted).
 */
@Injectable()
export class CallbackService {
  private readonly logger = new Logger(CallbackService.name);

  constructor(private readonly config: ConfigService) {}

  async notify(
    callbackUrl: string,
    payload: InvoiceCallbackPayload,
  ): Promise<boolean> {
    const secret = this.config.getOrThrow<string>('callbackSecret');
    const raw = JSON.stringify(payload);
    const signature = signPayload(raw, secret);

    try {
      await axios.post(callbackUrl, raw, {
        headers: {
          'Content-Type': 'application/json',
          'X-Signature': signature,
        },
        timeout: 15000,
      });
      this.logger.log(
        `Callback enviado a ${callbackUrl} para factura ${payload.invoiceId}.`,
      );
      return true;
    } catch (err) {
      this.logger.error(
        `Callback a ${callbackUrl} falló para factura ${payload.invoiceId}: ${String(err)}`,
      );
      return false;
    }
  }
}
