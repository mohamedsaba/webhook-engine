import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { RedisModule } from './modules/redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { EndpointsModule } from './modules/endpoints/endpoints.module';
import { EventsModule } from './modules/events/events.module';
import { DeliveryModule } from './modules/delivery/delivery.module';
import { LogsModule } from './modules/logs/logs.module';
import redisConfig from './config/redis.config';
import bullmqConfig from './config/bullmq.config';
import appConfig from './config/app.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env', './.env'],
      load: [redisConfig, bullmqConfig, appConfig],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const url = configService.get<string>('redis.url');
        if (url) {
          return { connection: { url } };
        }
        return {
          connection: {
            host: configService.get<string>('redis.host', 'localhost'),
            port: configService.get<number>('redis.port', 6379),
          },
        };
      },
      inject: [ConfigService],
    }),
    RedisModule,
    AuthModule,
    ProjectsModule,
    EndpointsModule,
    EventsModule,
    DeliveryModule,
    LogsModule,
  ],
})
export class AppModule {}
