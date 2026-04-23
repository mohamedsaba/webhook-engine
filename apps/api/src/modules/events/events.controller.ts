import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Headers,
  UseGuards,
  NotFoundException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { GetProject } from '../auth/decorators/get-project.decorator';

@ApiTags('events')
@ApiBearerAuth()
@UseGuards(ApiKeyGuard)
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @ApiOperation({ summary: 'Send a webhook event' })
  create(
    @GetProject('id') projectId: string,
    @Body() dto: CreateEventDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.eventsService.create(projectId, dto, idempotencyKey);
  }

  @Get()
  @ApiOperation({ summary: 'List recent events for the current project' })
  findAll(
    @GetProject('id') projectId: string,
    @Query('limit') limit?: string,
    @Query('before') before?: string,
    @Query('type') type?: string,
  ) {
    return this.eventsService.findAll(projectId, {
      limit: limit ? parseInt(limit, 10) : undefined,
      before,
      type,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific event' })
  async findOne(@Param('id') id: string) {
    const event = await this.eventsService.findOne(id);
    if (!event) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    return event;
  }

  @Get(':id/attempts')
  @ApiOperation({ summary: 'Get delivery attempts for a specific event' })
  async getAttempts(@Param('id') id: string) {
    const event = await this.eventsService.findOne(id);
    if (!event) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    return this.eventsService.getAttempts(id);
  }

  @Post(':id/retry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Manually retry delivery of a failed event' })
  async retry(
    @GetProject('id') projectId: string,
    @Param('id') id: string,
    @Body() body: { endpoint_id?: string },
  ) {
    return this.eventsService.retry(projectId, id, body.endpoint_id);
  }
}
