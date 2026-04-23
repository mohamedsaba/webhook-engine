import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { EventRecord } from '../../common/interfaces';

export interface RecordAttemptOptions {
  attemptId: string;
  eventId: string;
  endpointId: string;
  status: 'delivered' | 'failed';
  statusCode: number;
  responseBody: string;
  durationMs: number;
}

@Injectable()
export class LogsService {
  constructor(private readonly redis: RedisService) {}

  async recordAttempt(options: RecordAttemptOptions) {
    const { attemptId, eventId, endpointId, status, statusCode, responseBody, durationMs } = options;

    const attempt = {
      id: attemptId,
      eventId,
      endpointId,
      status,
      statusCode,
      responseBody,
      durationMs,
      timestamp: new Date().toISOString(),
    };

    const pipeline = this.redis.pipeline();
    pipeline.hset(this.redis.keyPatterns.attempt(attemptId), attempt);
    pipeline.lpush(this.redis.keyPatterns.eventAttempts(eventId), attemptId);
    pipeline.ltrim(this.redis.keyPatterns.eventAttempts(eventId), 0, 99); // Keep last 100 attempts per event
    
    // Also add to project-wide log stream
    const event = await this.redis.hgetall(this.redis.keyPatterns.event(eventId)) as unknown as EventRecord;
    if (event && event.projectId) {
      const logEntry = {
        attemptId,
        eventId,
        endpointId,
        status,
        statusCode: statusCode.toString(),
        durationMs: durationMs.toString(),
        type: event.type,
        timestamp: attempt.timestamp,
      };
      
      // Use XADD with MAXLEN ~ 1000 for efficient stream management
      pipeline.xadd(
        this.redis.keyPatterns.projectLog(event.projectId),
        'MAXLEN', '~', '1000',
        '*',
        ...Object.entries(logEntry).flat()
      );
    }

    await pipeline.exec();
  }

  async findByEvent(eventId: string) {
    const ids = await this.redis.lrange(this.redis.keyPatterns.eventAttempts(eventId), 0, -1);
    if (ids.length === 0) return [];

    return Promise.all(
      ids.map(id => this.redis.hgetall(this.redis.keyPatterns.attempt(id)))
    );
  }

  async getProjectLogs(projectId: string) {
    // For streams, we use xrange to get historical logs
    const entries = await this.redis.xrange(this.redis.keyPatterns.projectLog(projectId), '-', '+');
    return entries.map(([, fields]) => {
      const obj: any = {};
      for (let i = 0; i < fields.length; i += 2) {
        obj[fields[i]] = fields[i + 1];
      }
      return obj;
    });
  }

  async getStats(projectId: string) {
    // Count total events
    const eventCount = await this.redis.zcard(this.redis.keyPatterns.projectEvents(projectId));

    // Read recent log stream entries for success rate + avg latency
    const entries = await this.redis.xrange(
      this.redis.keyPatterns.projectLog(projectId), '-', '+',
    );

    let delivered = 0;
    let failed = 0;
    let totalDuration = 0;
    let durationCount = 0;

    for (const [, fields] of entries) {
      const obj: Record<string, string> = {};
      for (let i = 0; i < fields.length; i += 2) {
        obj[fields[i]] = fields[i + 1];
      }
      if (obj.status === 'delivered') delivered++;
      else if (obj.status === 'failed' || obj.status === 'dead') failed++;

      if (obj.durationMs) {
        totalDuration += parseInt(obj.durationMs, 10);
        durationCount++;
      }
    }

    const total = delivered + failed;
    const successRate = total > 0 ? ((delivered / total) * 100).toFixed(1) : '0';
    const avgLatency = durationCount > 0 ? Math.round(totalDuration / durationCount) : 0;

    return {
      totalEvents: eventCount,
      successRate: `${successRate}%`,
      avgLatencyMs: avgLatency,
      delivered,
      failed,
    };
  }

  async readStream(projectId: string, lastId: string) {
    // XREAD with BLOCK 5000 waits up to 5 seconds for new entries
    const results = await (this.redis as any).xread(
      'BLOCK', 5000,
      'COUNT', 10,
      'STREAMS', this.redis.keyPatterns.projectLog(projectId), lastId,
    );

    if (!results || results.length === 0) return [];

    const [, entries] = results[0];
    return entries.map(([id, fields]: [string, string[]]) => {
      const data: Record<string, string> = {};
      for (let i = 0; i < fields.length; i += 2) {
        data[fields[i]] = fields[i + 1];
      }
      return { id, data };
    });
  }

  async markDead(eventId: string, endpointId: string) {
    const event = await this.redis.hgetall(this.redis.keyPatterns.event(eventId)) as unknown as EventRecord;
    if (!event || !event.projectId) return;

    const pipeline = this.redis.pipeline();
    
    // Update event status to dead
    pipeline.hset(this.redis.keyPatterns.event(eventId), 'status', 'dead');
    
    // Log the dead-letter event in the stream
    const logEntry = {
      eventId,
      endpointId,
      status: 'dead',
      type: event.type,
      timestamp: new Date().toISOString(),
    };

    pipeline.xadd(
      this.redis.keyPatterns.projectLog(event.projectId),
      'MAXLEN', '~', '1000',
      '*',
      ...Object.entries(logEntry).flat()
    );

    await pipeline.exec();
  }
}
