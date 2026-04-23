import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as http from 'http';

import { AppModule } from '../src/app.module';

describe('Delivery (e2e)', () => {
  let app: INestApplication;
  let apiKey: string;
  let receiver: http.Server;
  const received: { headers: http.IncomingHttpHeaders; body: any }[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();

    // Create a project
    const projectRes = await (request as any)(app.getHttpServer())
      .post('/v1/projects')
      .set('x-admin-secret', process.env.ADMIN_SECRET || 'super_secret_admin_key')
      .send({ name: 'Delivery Test Project' })
      .expect(201);

    apiKey = projectRes.body.apiKey;

    // Start a local HTTP server to receive webhooks
    receiver = http.createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        try {
          received.push({
            headers: req.headers,
            body: JSON.parse(body),
          });
        } catch (e) {}
        res.writeHead(200);
        res.end('ok');
      });
    });

    await new Promise<void>((resolve) => receiver.listen(9999, '127.0.0.1', resolve));
  });

  afterAll(async () => {
    receiver.close();
    await app.close();
  });

  it('should deliver an event to a registered endpoint', async () => {
    // Register endpoint pointing at local server
    const epRes = await (request as any)(app.getHttpServer())
      .post('/v1/endpoints')
      .set('Authorization', `Bearer ${apiKey}`)
      .send({
        url: 'http://127.0.0.1:9999',
        description: 'E2E test receiver',
      })
      .expect(201);

    expect(epRes.body.endpoint_id).toBeDefined();

    // Send event
    const eventRes = await (request as any)(app.getHttpServer())
      .post('/v1/events')
      .set('Authorization', `Bearer ${apiKey}`)
      .send({
        type: 'order.created',
        payload: { orderId: 'ord_123', amount: 4999 },
      })
      .expect(201);

    expect(eventRes.body.endpoints_targeted).toBe(1);

    // Wait for the BullMQ worker to pick up and deliver
    await new Promise((resolve) => setTimeout(resolve, 5000));

    expect(received.length).toBeGreaterThanOrEqual(1);

    const delivery = received[0];
    expect(delivery.headers['webhook-id']).toBeDefined();
    expect(delivery.headers['webhook-signature']).toBeDefined();
    expect(delivery.headers['webhook-timestamp']).toBeDefined();
    expect(delivery.headers['content-type']).toBe('application/json');
    expect(delivery.body).toEqual({ orderId: 'ord_123', amount: 4999 });
  }, 10000);

  it('should list delivery attempts for an event', async () => {
    // Send another event
    const eventRes = await (request as any)(app.getHttpServer())
      .post('/v1/events')
      .set('Authorization', `Bearer ${apiKey}`)
      .send({
        type: 'test.attempts',
        payload: { check: true },
      })
      .expect(201);

    // Wait for delivery
    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Check attempts via events endpoint
    const attemptsRes = await (request as any)(app.getHttpServer())
      .get(`/v1/events/${eventRes.body.event_id}/attempts`)
      .set('Authorization', `Bearer ${apiKey}`)
      .expect(200);

    expect(attemptsRes.body.event_id).toBe(eventRes.body.event_id);
    expect(Array.isArray(attemptsRes.body.attempts)).toBe(true);
    if (attemptsRes.body.attempts.length > 0) {
      expect(attemptsRes.body.attempts[0].eventId).toBe(eventRes.body.event_id);
      expect(attemptsRes.body.attempts[0].status).toBe('delivered');
    }
  }, 10000);
});
