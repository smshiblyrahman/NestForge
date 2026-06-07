import {
  Controller,
  Get,
  Delete,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiResponse, ApiSecurity } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { HistoryService } from './history.service';
import { ApiKeyGuard } from '../auth/api-key.guard';

@ApiTags('history')
@ApiSecurity('X-API-Key')
@UseGuards(ThrottlerGuard, ApiKeyGuard)
@Controller('history')
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get()
  @ApiOperation({ summary: 'List all past generations' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiQuery({ name: 'offset', required: false, type: Number, description: 'Page offset' })
  @ApiResponse({ status: 200, description: 'Paginated list of history entries' })
  findAll(
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.historyService.findAll(+limit, +offset);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single generation result by ID' })
  @ApiResponse({ status: 200, description: 'Generation history entry' })
  @ApiResponse({ status: 404, description: 'Not found' })
  findOne(@Param('id') id: string) {
    return this.historyService.findById(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a history entry' })
  @ApiResponse({ status: 204, description: 'Deleted successfully' })
  remove(@Param('id') id: string) {
    return this.historyService.delete(id);
  }
}
