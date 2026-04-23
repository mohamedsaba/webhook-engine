import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { DeliveryService } from './delivery.service';
import { LogsService } from '../logs/logs.service';
import { RedisService } from '../redis/redis.service';
import { generateId } from '../../common/utils/generate-id';
import { EndpointRecord, EventRecord, ProjectRecord } from '../../common/interfaces';
import { DeliveryJobData } from './delivery.types';

@Processor('webhook-delivery')
export class DeliveryProcessor extends WorkerHost {
  constructor(
    private readonly deliveryService: DeliveryService,
    private readonly logsService: LogsService,
    private readonly redis: RedisService,
  ) {
    super();
  }

  async process(job: Job<DeliveryJobData>): Promise<any> {
    const { eventId, endpointId, attempt } = job.data;

    // Fetch event and endpoint from Redis
    const [event, endpoint] = await Promise.all([
      this.redis.hgetall(this.redis.keyPatterns.event(eventId)) as unknown as EventRecord,
      this.redis.hgetall(this.redis.keyPatterns.endpoint(endpointId)) as unknown as EndpointRecord,
    ]);

    if (!event || Object.keys(event).length === 0 || !endpoint || Object.keys(endpoint).length === 0) {
      throw new Error(`Event or endpoint not found`);
    }

    const project = await this.redis.hgetall(this.redis.keyPatterns.projectId(event.projectId)) as unknown as ProjectRecord;
    if (!project || Object.keys(project).length === 0) {
      throw new Error(`Project not found`);
    }

    if (endpoint.active === 'false') {
      return { skipped: true, reason: 'endpoint_paused' };
    }

    const start = Date.now();
    const attemptId = generateId('att');

    try {
      const result = await this.deliveryService.deliver({
        url: endpoint.url,
        payload: event.payload,
        eventId,
        eventType: event.type,
        signingSecret: project.signingSecret,
        attemptNumber: attempt,
      });

      const duration = Date.now() - start;

      await this.logsService.recordAttempt({
        attemptId,
        eventId,
        endpointId,
        status: 'delivered',
        statusCode: result.statusCode,
        responseBody: result.body.slice(0, 500),
        durationMs: duration,
      });

      return { success: true };
    } catch (error: any) {
      const duration = Date.now() - start;
      const statusCode = error.response?.status ?? 0;

      await this.logsService.recordAttempt({
        attemptId,
        eventId,
        endpointId,
        status: 'failed',
        statusCode,
        responseBody: (error.message || 'Unknown error').slice(0, 500),
        durationMs: duration,
      });

      // Re-throw so BullMQ triggers the retry schedule
      throw error;
    }
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<any>, err: Error) {
    const maxAttempts = 5;
    if (job.attemptsMade >= maxAttempts) {
      await this.logsService.markDead(job.data.eventId, job.data.endpointId);
    }
  }
}
