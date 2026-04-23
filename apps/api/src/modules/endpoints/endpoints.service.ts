import { Injectable, NotFoundException } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { CreateEndpointDto } from './dto/create-endpoint.dto';
import { UpdateEndpointDto } from './dto/update-endpoint.dto';
import { generateId } from '../../common/utils/generate-id';
import * as crypto from 'crypto';
import { Endpoint, EndpointRecord } from '../../common/interfaces';

@Injectable()
export class EndpointsService {
  constructor(private readonly redis: RedisService) {}

  async create(projectId: string, dto: CreateEndpointDto) {
    const id = generateId('ep');
    const secret = `whsec_${crypto.randomBytes(24).toString('base64url')}`;
    
    const endpoint = {
      id,
      projectId,
      url: dto.url,
      description: dto.description || '',
      secret,
      events: JSON.stringify(dto.event_types || []),
      active: 'true',
      createdAt: new Date().toISOString(),
    };

    const pipeline = this.redis.pipeline();
    pipeline.hset(this.redis.keyPatterns.endpoint(id), endpoint);
    pipeline.sadd(this.redis.keyPatterns.projectEndpoints(projectId), id);
    await pipeline.exec();

    // Return signing_secret only on creation (shown once)
    return {
      endpoint_id: id,
      url: endpoint.url,
      description: endpoint.description,
      signing_secret: secret,
      created_at: endpoint.createdAt,
    };
  }

  async findAll(projectId: string): Promise<Endpoint[]> {
    const ids = await this.redis.smembers(this.redis.keyPatterns.projectEndpoints(projectId));
    if (ids.length === 0) return [];

    const endpoints = await Promise.all(
      ids.map(id => this.redis.hgetall(this.redis.keyPatterns.endpoint(id)) as unknown as Promise<EndpointRecord>)
    );

    return endpoints.map(e => ({
      ...e,
      events: e.events ? JSON.parse(e.events) : [],
    })) as Endpoint[];
  }

  async findOne(id: string): Promise<Endpoint> {
    const endpoint = await this.redis.hgetall(this.redis.keyPatterns.endpoint(id)) as unknown as EndpointRecord;
    if (!endpoint || Object.keys(endpoint).length === 0) {
      throw new NotFoundException(`Endpoint ${id} not found`);
    }
    return {
      ...endpoint,
      events: endpoint.events ? JSON.parse(endpoint.events) : [],
    } as Endpoint;
  }

  async update(projectId: string, id: string, dto: UpdateEndpointDto): Promise<Endpoint> {
    const endpoint = await this.findOne(id);
    if (endpoint.projectId !== projectId) {
      throw new NotFoundException(`Endpoint ${id} not found in this project`);
    }

    const updates: Record<string, string> = {};
    if (dto.url !== undefined) updates.url = dto.url;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.event_types !== undefined) updates.events = JSON.stringify(dto.event_types);
    if (dto.active !== undefined) updates.active = dto.active;

    if (Object.keys(updates).length > 0) {
      await this.redis.hset(this.redis.keyPatterns.endpoint(id), updates);
    }

    return this.findOne(id);
  }

  async delete(projectId: string, id: string) {
    const endpoint = await this.findOne(id);
    if (endpoint.projectId !== projectId) {
      throw new NotFoundException(`Endpoint ${id} not found in this project`);
    }

    const pipeline = this.redis.pipeline();
    pipeline.del(this.redis.keyPatterns.endpoint(id));
    pipeline.srem(this.redis.keyPatterns.projectEndpoints(projectId), id);
    await pipeline.exec();
    
    return { success: true };
  }
}
