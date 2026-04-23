export interface DeliveryJobData {
  eventId: string;
  endpointId: string;
  attempt: number;
}

export interface DeliverOptions {
  url: string;
  payload: string;
  eventId: string;
  eventType: string;
  signingSecret: string;
  attemptNumber: number;
}

export interface DeliveryResult {
  statusCode: number;
  body: string;
}
