import { IsString, IsUrl, IsOptional, IsArray, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateEndpointDto {
  @ApiProperty({ example: 'https://example.com/webhook', required: false })
  @IsUrl({ require_tld: false, require_protocol: true })
  @IsOptional()
  url?: string;

  @ApiProperty({ example: 'Updated description', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: ['order.created', 'order.cancelled'], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  event_types?: string[];

  @ApiProperty({ example: 'true', required: false })
  @IsIn(['true', 'false'])
  @IsOptional()
  active?: string;
}
