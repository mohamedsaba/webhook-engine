import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiKeyService } from './api-key.service';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly apiKeyService: ApiKeyService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    const apiKey = authHeader.split(' ')[1];
    const project = await this.apiKeyService.validateKey(apiKey);

    if (!project) {
      throw new UnauthorizedException('Invalid API key');
    }

    // Attach project to request for use in controllers
    request['project'] = project;
    return true;
  }
}
