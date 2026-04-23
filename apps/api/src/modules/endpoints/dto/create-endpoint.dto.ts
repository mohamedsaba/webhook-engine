import { IsString, IsUrl, IsOptional, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateEndpointDto {
  @ApiProperty({ example: 'https://example.com/webhook' })
  @IsUrl({ require_tld: false, require_protocol: true }) // Allow localhost and IP addresses for local dev
  url: string;

  @ApiProperty({ example: 'Production Webhook Target', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: ['order.created', 'order.cancelled'], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  event_types?: string[];
}
