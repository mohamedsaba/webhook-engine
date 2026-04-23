import { DeliveryService } from './delivery.service';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('DeliveryService', () => {
  let service: DeliveryService;

  const baseOpts = {
    url: 'https://example.com/webhook',
    payload: '{"orderId":"ord_123"}',
    eventId: 'evt_abc',
    eventType: 'order.created',
    signingSecret: 'whsec_test',
    attemptNumber: 1,
  };

  beforeEach(() => {
    service = new DeliveryService();
    jest.clearAllMocks();
  });

  it('returns result on 200 (success)', async () => {
    mockedAxios.post.mockResolvedValue({
      status: 200,
      data: 'ok',
    });

    const result = await service.deliver(baseOpts);
    expect(result.statusCode).toBe(200);
    expect(result.body).toBe('ok');
  });

  it('does not retry on 400 (client error)', async () => {
    mockedAxios.post.mockResolvedValue({
      status: 400,
      data: 'Bad Request',
    });

    const result = await service.deliver(baseOpts);
    expect(result.statusCode).toBe(400);
    // No error thrown = no retry triggered
  });

  it('does not retry on 404', async () => {
    mockedAxios.post.mockResolvedValue({
      status: 404,
      data: 'Not Found',
    });

    const result = await service.deliver(baseOpts);
    expect(result.statusCode).toBe(404);
  });

  it('throws on 503 (triggers BullMQ retry)', async () => {
    mockedAxios.post.mockResolvedValue({
      status: 503,
      data: 'Service Unavailable',
    });

    await expect(service.deliver(baseOpts)).rejects.toThrow('Server error: 503');
  });

  it('throws on 500 (triggers BullMQ retry)', async () => {
    mockedAxios.post.mockResolvedValue({
      status: 500,
      data: 'Internal Server Error',
    });

    await expect(service.deliver(baseOpts)).rejects.toThrow('Server error: 500');
  });

  it('sends correct webhook headers', async () => {
    mockedAxios.post.mockResolvedValue({ status: 200, data: 'ok' });

    await service.deliver(baseOpts);

    const call = mockedAxios.post.mock.calls[0];
    const headers = call[2]?.headers;

    expect(headers['webhook-id']).toBe('evt_abc');
    expect(headers['webhook-signature']).toMatch(/^v1,[a-f0-9]{64}$/);
    expect(headers['webhook-timestamp']).toBeDefined();
    expect(headers['webhook-attempt']).toBe('1');
    expect(headers['Content-Type']).toBe('application/json');
    expect(headers['user-agent']).toBe('WebhookEngine/1.0');
  });

  it('sets a 30 second timeout', async () => {
    mockedAxios.post.mockResolvedValue({ status: 200, data: 'ok' });

    await service.deliver(baseOpts);

    const call = mockedAxios.post.mock.calls[0];
    expect(call[2]?.timeout).toBe(30_000);
  });
});
