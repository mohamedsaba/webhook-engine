import * as crypto from 'crypto';
import {
  WebhookClientConfig,
  SendOptions,
  SendResult,
  Endpoint,
  Attempt,
  LogEntry,
  ProjectStats,
} from './types';

export class WebhookClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(config: WebhookClientConfig) {
    this.baseUrl = config.baseUrl;
    this.apiKey = config.apiKey;
  }

  async send(
    type: string,
    payload: Record<string, unknown>,
    options?: SendOptions,
  ): Promise<SendResult> {
    const res = await this.apiRequest('/v1/events', {
      method: 'POST',
      body: JSON.stringify({ type, payload }),
      headers: options?.idempotencyKey
        ? { 'Idempotency-Key': options.idempotencyKey }
        : {},
    });

    return res.json();
  }

  async listEndpoints(): Promise<Endpoint[]> {
    const res = await this.apiRequest('/v1/endpoints');
    return res.json();
  }

  async createEndpoint(data: {
    url: string;
    description?: string;
    event_types?: string[];
  }): Promise<Endpoint> {
    const res = await this.apiRequest('/v1/endpoints', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.json();
  }

  async getEventAttempts(eventId: string): Promise<{ event_id: string; attempts: Attempt[] }> {
    const res = await this.apiRequest(`/v1/events/${eventId}/attempts`);
    return res.json();
  }

  async retry(eventId: string, endpointId?: string): Promise<void> {
    await this.apiRequest(`/v1/events/${eventId}/retry`, {
      method: 'POST',
      body: JSON.stringify({ endpoint_id: endpointId }),
    });
  }

  async getLogs(): Promise<LogEntry[]> {
    const res = await this.apiRequest('/v1/logs');
    return res.json();
  }

  async getStats(): Promise<ProjectStats> {
    const res = await this.apiRequest('/v1/logs/stats');
    return res.json();
  }

  private async apiRequest(path: string, init?: RequestInit): Promise<Response> {
    const url = `${this.baseUrl}${path}`;
    const response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        ...init?.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Webhook API Error (${response.status}): ${error}`);
    }

    return response;
  }

  /**
   * Verifies the signature of an incoming webhook.
   * @param payload Raw request body string
   * @param signatureHeader Value of the 'webhook-signature' header
   * @param timestampHeader Value of the 'webhook-timestamp' header
   * @param secret The signing secret for the project
   */
  public static verifySignature(
    payload: string,
    signatureHeader: string,
    timestampHeader: string,
    secret: string,
  ): boolean {
    if (!signatureHeader || !timestampHeader || !secret) return false;

    const [version, signature] = signatureHeader.split(',');
    if (version !== 'v1' || !signature) return false;

    const toSign = `${timestampHeader}.${payload}`;
    const expected = crypto
      .createHmac('sha256', secret)
      .update(toSign)
      .digest('hex');

    if (signature.length !== expected.length) {
      return false;
    }

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expected),
    );
  }
}
