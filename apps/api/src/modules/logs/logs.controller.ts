import { Controller, Get, Param, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LogsService } from './logs.service';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { ApiKeyService } from '../auth/api-key.service';
import { GetProject } from '../auth/decorators/get-project.decorator';

@ApiTags('logs')
@Controller('logs')
export class LogsController {
  constructor(
    private readonly logsService: LogsService,
    private readonly apiKeyService: ApiKeyService,
  ) {}

  @Get()
  @ApiBearerAuth()
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'Get recent delivery logs for the project' })
  getProjectLogs(@GetProject('id') projectId: string) {
    return this.logsService.getProjectLogs(projectId);
  }

  @Get('stats')
  @ApiBearerAuth()
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'Get delivery statistics for the project' })
  getStats(@GetProject('id') projectId: string) {
    return this.logsService.getStats(projectId);
  }

  @Get('event/:eventId')
  @ApiBearerAuth()
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'Get delivery attempts for a specific event' })
  getEventAttempts(@Param('eventId') eventId: string) {
    return this.logsService.findByEvent(eventId);
  }

  @Get('stream')
  @ApiOperation({ summary: 'SSE live delivery feed' })
  async stream(
    @Query('token') token: string,
    @Req() req: any,
    @Res() res: any,
  ) {
    // Auth via query param since EventSource can't set headers
    if (!token) {
      res.status(401).json({ message: 'Missing token query parameter' });
      return;
    }

    const project = await this.apiKeyService.validateKey(token);
    if (!project) {
      res.status(401).json({ message: 'Invalid token' });
      return;
    }

    const projectId = project.id;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    // Send initial connection event
    res.write(`data: ${JSON.stringify({ type: 'connected', projectId })}\n\n`);

    // Track the last stream ID we've seen
    let lastId = '$';
    let closed = false;

    req.on('close', () => {
      closed = true;
    });

    const poll = async () => {
      if (closed) return;

      try {
        const results = await this.logsService.readStream(projectId, lastId);
        if (results && results.length > 0) {
          for (const entry of results) {
            lastId = entry.id;
            res.write(`data: ${JSON.stringify(entry.data)}\n\n`);
          }
        }
      } catch (err) {
        console.error('SSE Stream Error:', err);
        // Wait a bit before retrying on error to avoid spamming
        await new Promise(resolve => setTimeout(resolve, 5000));
      }

      if (!closed) {
        // Use setImmediate or a very small timeout for next tick
        setTimeout(poll, 100);
      }
    };

    poll();
  }
}
