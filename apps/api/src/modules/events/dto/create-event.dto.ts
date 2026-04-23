import { IsString, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateEventDto {
  @ApiProperty({ example: 'order.created' })
  @IsString()
  type: string;

  @ApiProperty({ example: { orderId: 'ord_123', amount: 4999, currency: 'usd' } })
  @IsObject()
  payload: Record<string, any>;
}
