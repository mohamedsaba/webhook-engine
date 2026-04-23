import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';

import { AppModule } from '../src/app.module';

describe('Idempotency (e2e)', () => {
  let app: INestApplication;
  let apiKey: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();

    const projectRes = await (request as any)(app.getHttpServer())
      .post('/v1/projects')
      .set('x-admin-secret', process.env.ADMIN_SECRET || 'super_secret_admin_key')
      .send({ name: 'Idempotency Test' })
      .expect(201);
    
    apiKey = projectRes.body.apiKey;
  });

  afterAll(async () => {
    await app.close();
  });

  it('should return the same event ID for duplicate idempotency keys', async () => {
    const idempotencyKey = `key_${Math.random()}`;
    const payload = { data: 'test' };

    // First request
    const res1 = await (request as any)(app.getHttpServer())
      .post('/v1/events')
      .set('Authorization', `Bearer ${apiKey}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({
        type: 'test.idempotent',
        payload,
      })
      .expect(201);

    const eventId = res1.body.event_id;

    // Second request with same key
    const res2 = await (request as any)(app.getHttpServer())
      .post('/v1/events')
      .set('Authorization', `Bearer ${apiKey}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({
        type: 'test.idempotent',
        payload,
      })
      .expect(201);

    expect(res2.body.event_id).toBe(eventId);
  });
});
