import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { signPayload } from '../../common/utils/sign-payload';
import { DeliverOptions, DeliveryResult } from './delivery.types';

@Injectable()
export class DeliveryService {
  async deliver(options: DeliverOptions): Promise<DeliveryResult> {
    const {
      url,
      payload,
      eventId,
      eventType,
      signingSecret,
      attemptNumber,
    } = options;

    const timestamp = Math.floor(Date.now() / 1000).toString();
    // Ensure payload is a clean stringified JSON if it's already a string, or stringify it if it's an object
    const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
    const signature = signPayload(signingSecret, timestamp, body);

    const response = await axios.post(url, body, {
      timeout: 30_000, // 30 second timeout per delivery attempt
      headers: {
        'Content-Type': 'application/json',
        'webhook-id': eventId,
        'webhook-timestamp': timestamp,
        'webhook-signature': `v1,${signature}`,
        'webhook-attempt': attemptNumber.toString(),
        'user-agent': 'WebhookEngine/1.0',
      },
      validateStatus: (status) => status < 500,
    });

    if (response.status >= 500) {
      throw new Error(`Server error: ${response.status}`);
    }

    return {
      statusCode: response.status,
      body: typeof response.data === 'string'
        ? response.data
        : JSON.stringify(response.data),
    };
  }
}
