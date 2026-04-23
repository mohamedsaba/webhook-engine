import { Injectable, BadRequestException, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { RedisService } from '../redis/redis.service';
import { EndpointsService } from '../endpoints/endpoints.service';
import { CreateEventDto } from './dto/create-event.dto';
import { generateId } from '../../common/utils/generate-id';
import { EventRecord, Endpoint } from '../../common/interfaces';

@Injectable()
export class EventsService {
  constructor(
    @Inject(forwardRef(() => RedisService))
    private readonly redis: RedisService,
    @Inject(forwardRef(() => EndpointsService))
    private readonly endpointsService: EndpointsService,
    @InjectQueue('webhook-delivery') private readonly deliveryQueue: Queue,
  ) {}

  async create(projectId: string, dto: CreateEventDto, idempotencyKey?: string) {
    const { type, payload } = dto;

    // 1. Check idempotency if key provided
    if (idempotencyKey) {
      const existingId = await this.redis.get(
        this.redis.keyPatterns.idempotency(projectId, idempotencyKey)
      );
      if (existingId) {
        return this.findOne(existingId);
      }
    }

    const id = generateId('evt');
    const event = {
      id,
      projectId,
      type,
      payload: JSON.stringify(payload),
      createdAt: new Date().toISOString(),
    };

    // 2. Store event and idempotency key
    const now = Date.now();
    const pipeline = this.redis.pipeline();
    pipeline.hset(this.redis.keyPatterns.event(id), event);
    pipeline.zadd(this.redis.keyPatterns.projectEvents(projectId), now, id);
    
    if (idempotencyKey) {
      pipeline.set(
        this.redis.keyPatterns.idempotency(projectId, idempotencyKey),
        id,
        'EX',
        86400 // 24 hours
      );
    }
    await pipeline.exec();

    // 3. Fan-out to endpoints
    const endpoints = await this.endpointsService.findAll(projectId);
    const activeEndpoints = endpoints.filter((e: Endpoint) => {
      if (e.active !== 'true') return false;
      // If endpoint has specific events listed, check if this event type matches
      if (e.events && e.events.length > 0) {
        return e.events.includes(type) || e.events.includes('*');
      }
      return true; // Send all events if none specified
    });

    // 4. Queue delivery jobs
    const jobs = activeEndpoints.map(endpoint => ({
      name: 'deliver',
      data: {
        eventId: id,
        endpointId: endpoint.id,
        attempt: 1,
      },
      opts: {
        jobId: `${id}_${endpoint.id}`, // Prevent duplicate delivery to same endpoint for same event
        attempts: 5,
        backoff: {
          type: 'exponential',
          delay: 10_000,
        },
      },
    }));

    if (jobs.length > 0) {
      await this.deliveryQueue.addBulk(jobs);
    }

    return {
      event_id: id,
      status: 'queued',
      endpoints_targeted: activeEndpoints.length,
      created_at: event.createdAt,
    };
  }

  async findAll(projectId: string, opts?: { limit?: number; before?: string; type?: string }) {
    const limit = opts?.limit || 20;

    // Determine score ceiling for pagination
    let maxScore = '+inf';
    if (opts?.before) {
      const beforeEvent = await this.redis.hgetall(this.redis.keyPatterns.event(opts.before));
      if (beforeEvent?.createdAt) {
        const ts = new Date(beforeEvent.createdAt).getTime();
        maxScore = `(${ts}`; // exclusive
      }
    }

    // Fetch one extra to know if there are more
    const ids = await this.redis.zrevrangebyscore(
      this.redis.keyPatterns.projectEvents(projectId),
      maxScore, '-inf', 'LIMIT', 0, limit + 1,
    );

    if (ids.length === 0) return { data: [], has_more: false };

    const hasMore = ids.length > limit;
    const pageIds = hasMore ? ids.slice(0, limit) : ids;

    const events = await Promise.all(
      pageIds.map(id => this.redis.hgetall(this.redis.keyPatterns.event(id)) as any)
    );

    let results = events
      .filter(e => e && Object.keys(e).length > 0)
      .map(e => ({
        event_id: e.id,
        type: e.type,
        status: e.status || 'queued',
        created_at: e.createdAt,
      }));

    // Filter by type if specified
    if (opts?.type) {
      results = results.filter(e => e.type === opts.type);
    }

    return { data: results, has_more: hasMore };
  }

  async getAttempts(eventId: string) {
    const ids = await this.redis.lrange(
      this.redis.keyPatterns.eventAttempts(eventId), 0, -1,
    );
    if (ids.length === 0) return { event_id: eventId, attempts: [] };

    const attempts = await Promise.all(
      ids.map(id => this.redis.hgetall(this.redis.keyPatterns.attempt(id)))
    );

    return { event_id: eventId, attempts };
  }

  async findOne(id: string) {
    const event = await this.redis.hgetall(this.redis.keyPatterns.event(id));
    if (!event || Object.keys(event).length === 0) {
      return null;
    }
    return {
      event_id: event.id,
      type: event.type,
      payload: event.payload ? JSON.parse(event.payload) : {},
      status: event.status || 'queued',
      created_at: event.createdAt,
    };
  }

  async retry(projectId: string, eventId: string, endpointId?: string) {
    const event = await this.redis.hgetall(this.redis.keyPatterns.event(eventId));
    if (!event || Object.keys(event).length === 0) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }
    if (event.projectId !== projectId) {
      throw new NotFoundException(`Event ${eventId} not found in this project`);
    }

    let targetEndpointIds: string[];

    if (endpointId) {
      // Retry for a specific endpoint
      const endpoint = await this.redis.hgetall(this.redis.keyPatterns.endpoint(endpointId));
      if (!endpoint || Object.keys(endpoint).length === 0) {
        throw new NotFoundException(`Endpoint ${endpointId} not found`);
      }
      targetEndpointIds = [endpointId];
    } else {
      // Retry for all endpoints in the project
      targetEndpointIds = await this.redis.smembers(
        this.redis.keyPatterns.projectEndpoints(projectId),
      );
    }

    const jobs = targetEndpointIds.map(epId => ({
      name: 'deliver',
      data: {
        eventId,
        endpointId: epId,
        attempt: 1,
      },
      opts: {
        jobId: `${eventId}_${epId}_retry_${Date.now()}`,
        attempts: 5,
        backoff: {
          type: 'exponential' as const,
          delay: 10_000,
        },
      },
    }));

    if (jobs.length > 0) {
      await this.deliveryQueue.addBulk(jobs);
    }

    return {
      event_id: eventId,
      status: 'retrying',
      endpoints_targeted: targetEndpointIds.length,
    };
  }
}
