import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const adminSecret = this.configService.get<string>('app.adminSecret') || 'super_secret_admin_key';
    const providedSecret = request.headers['x-admin-secret'];

    if (!adminSecret) {
      throw new Error('ADMIN_SECRET is not configured on the server');
    }

    if (providedSecret !== adminSecret) {
      throw new UnauthorizedException('Invalid admin secret');
    }

    return true;
  }
}
