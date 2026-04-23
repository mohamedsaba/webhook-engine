import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { generateId } from '../../common/utils/generate-id';
import * as crypto from 'crypto';
import { ProjectRecord } from '../../common/interfaces';

@Injectable()
export class ProjectsService {
  constructor(private readonly redis: RedisService) {}

  async createProject(name: string) {
    const id = generateId('prj');
    const apiKey = `sk_live_${crypto.randomBytes(24).toString('hex')}`;
    const signingSecret = `whsec_${crypto.randomBytes(24).toString('hex')}`;
    const createdAt = Date.now();

    const project = {
      id,
      name,
      apiKey,
      signingSecret,
      createdAt: createdAt.toString(),
    };

    // Store project by API Key for lookup
    await this.redis.hset(this.redis.keyPatterns.project(apiKey), project);
    
    // Also store by ID for other lookups if needed
    await this.redis.hset(this.redis.keyPatterns.projectId(id), project);

    return project;
  }

  async getProjectByApiKey(apiKey: string) {
    return this.redis.hgetall(this.redis.keyPatterns.project(apiKey));
  }
}
