export class WebhookClientError extends Error {
  constructor(
    public override message: string,
    public statusCode?: number,
    public body?: any
  ) {
    super(message);
    this.name = 'WebhookClientError';
  }
}

export class WebhookSignatureError extends WebhookClientError {
  constructor(message: string = 'Invalid webhook signature') {
    super(message, 401);
    this.name = 'WebhookSignatureError';
  }
}

export class WebhookTimeoutError extends WebhookClientError {
  constructor(message: string = 'Request timed out') {
    super(message, 408);
    this.name = 'WebhookTimeoutError';
  }
}
