import { Injectable, OnModuleDestroy, OnModuleInit, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService extends Redis implements OnModuleInit, OnModuleDestroy {
  private readonly configService: ConfigService;
  constructor(@Inject(ConfigService) configService: ConfigService) {
    const url = configService.get<string>('redis.url');
    if (url) {
      super(url);
    } else {
      super({
        host: configService.get<string>('redis.host', 'localhost'),
        port: configService.get<number>('redis.port', 6379),
      });
    }
    this.configService = configService;
  }

  onModuleInit() {
    // Optionally handle connection events
  }

  async onModuleDestroy() {
    await this.quit();
  }

  // Key patterns
  keyPatterns = {
    project: (apiKey: string) => `project:${apiKey}`,
    projectId: (id: string) => `project_id:${id}`,
    endpoint: (id: string) => `endpoint:${id}`,
    projectEndpoints: (projectId: string) => `project:${projectId}:endpoints`,
    event: (id: string) => `event:${id}`,
    projectEvents: (projectId: string) => `project:${projectId}:events`,
    attempt: (id: string) => `attempt:${id}`,
    eventAttempts: (eventId: string) => `event:${eventId}:attempts`,
    projectLog: (projectId: string) => `project:${projectId}:log`,
    idempotency: (projectId: string, key: string) => `idempotency:${projectId}:${key}`,
  };
}
