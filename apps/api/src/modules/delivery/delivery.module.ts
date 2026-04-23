import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { DeliveryService } from './delivery.service';
import { DeliveryProcessor } from './delivery.processor';
import { RedisModule } from '../redis/redis.module';
import { LogsModule } from '../logs/logs.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'webhook-delivery',
    }),
    RedisModule,
    LogsModule,
  ],
  providers: [DeliveryService, DeliveryProcessor],
  exports: [DeliveryService],
})
export class DeliveryModule {}
