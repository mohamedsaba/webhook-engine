export interface WebhookClientConfig {
  baseUrl: string;
  apiKey: string;
}

export interface SendOptions {
  idempotencyKey?: string;
}

export interface SendResult {
  event_id: string;
  status: string;
  endpoints_targeted: number;
  created_at: string;
}

export interface Endpoint {
  endpoint_id: string;
  url: string;
  signing_secret?: string;
  description?: string;
  event_types: string[];
  active: boolean;
  created_at: string;
}

export interface Attempt {
  id: string;
  eventId: string;
  endpointId: string;
  status: string;
  statusCode: number;
  responseBody: string;
  durationMs: number;
  timestamp: string;
}

export interface LogEntry {
  attemptId: string;
  eventId: string;
  endpointId: string;
  status: string;
  statusCode: string;
  durationMs: string;
  type: string;
  timestamp: string;
}

export interface ProjectStats {
  totalEvents: number;
  successRate: string;
  avgLatencyMs: number;
  delivered: number;
  failed: number;
}
