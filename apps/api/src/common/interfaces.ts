export interface ProjectRecord {
  id: string;
  name: string;
  apiKey: string;
  signingSecret: string;
  createdAt: string;
}

export interface EndpointRecord {
  id: string;
  projectId: string;
  url: string;
  description: string;
  secret: string;
  events: string;
  active: string;
  createdAt: string;
}

export interface Endpoint {
  id: string;
  projectId: string;
  url: string;
  description: string;
  secret: string;
  events: string[];
  active: string;
  createdAt: string;
}

export interface EventRecord {
  id: string;
  projectId: string;
  type: string;
  payload: string;
  createdAt: string;
}

export interface AttemptRecord {
  id: string;
  eventId: string;
  endpointId: string;
  status: 'delivered' | 'failed';
  statusCode: number;
  responseBody: string;
  durationMs: number;
  timestamp: string;
}
