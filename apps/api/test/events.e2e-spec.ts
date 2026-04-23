import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';

import { AppModule } from '../src/app.module';

describe('EventsController (e2e)', () => {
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

    // Create a project to get an API key
    // Note: This requires ADMIN_SECRET to be set in the environment
    const projectRes = await (request as any)(app.getHttpServer())
      .post('/v1/projects')
      .set('x-admin-secret', process.env.ADMIN_SECRET || 'super_secret_admin_key')
      .send({ name: 'Test Project' })
      .expect(201);
    
    apiKey = projectRes.body.apiKey;
  });

  afterAll(async () => {
    await app.close();
  });

  it('/v1/events (POST) - should create an event', () => {
    return (request as any)(app.getHttpServer())
      .post('/v1/events')
      .set('Authorization', `Bearer ${apiKey}`)
      .send({
        type: 'test.event',
        payload: { foo: 'bar' },
      })
      .expect(201)
      .expect((res) => {
        expect(res.body.event_id).toBeDefined();
        expect(res.body.status).toBe('queued');
        expect(res.body.endpoints_targeted).toBeDefined();
      });
  });

  it('/v1/events (POST) - should fail without auth', () => {
    return (request as any)(app.getHttpServer())
      .post('/v1/events')
      .send({
        type: 'test.event',
        payload: { foo: 'bar' },
      })
      .expect(401);
  });
});
