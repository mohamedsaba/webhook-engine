import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EndpointsService } from './endpoints.service';
import { CreateEndpointDto } from './dto/create-endpoint.dto';
import { UpdateEndpointDto } from './dto/update-endpoint.dto';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { GetProject } from '../auth/decorators/get-project.decorator';

@ApiTags('endpoints')
@ApiBearerAuth()
@UseGuards(ApiKeyGuard)
@Controller('endpoints')
export class EndpointsController {
  constructor(private readonly endpointsService: EndpointsService) {}

  private formatEndpoint(ep: any) {
    return {
      endpoint_id: ep.id,
      url: ep.url,
      description: ep.description,
      event_types: ep.events || [],
      active: ep.active === 'true',
      created_at: ep.createdAt,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Register a destination URL' })
  create(@GetProject('id') projectId: string, @Body() dto: CreateEndpointDto) {
    // create() already returns the blueprint format with signing_secret
    return this.endpointsService.create(projectId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all endpoints for the current project' })
  async findAll(@GetProject('id') projectId: string) {
    const endpoints = await this.endpointsService.findAll(projectId);
    return endpoints.map(ep => this.formatEndpoint(ep));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific endpoint' })
  async findOne(@Param('id') id: string) {
    const ep = await this.endpointsService.findOne(id);
    return this.formatEndpoint(ep);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an endpoint' })
  async update(
    @GetProject('id') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEndpointDto,
  ) {
    const ep = await this.endpointsService.update(projectId, id, dto);
    return this.formatEndpoint(ep);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an endpoint' })
  remove(@GetProject('id') projectId: string, @Param('id') id: string) {
    return this.endpointsService.delete(projectId, id);
  }
}
