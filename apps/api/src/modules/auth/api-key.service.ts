import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class ApiKeyService {
  constructor(private readonly redis: RedisService) {}

  async validateKey(apiKey: string): Promise<any | null> {
    const projectData = await this.redis.hgetall(this.redis.keyPatterns.project(apiKey));
    if (Object.keys(projectData).length === 0) {
      return null;
    }
    return projectData;
  }
}
