import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HealthService, HealthReport } from './health.service';
import { Public } from '../common/decorators/public.decorator';
import { ApiResponse } from '../common/dto/api-response';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @Public()
  async check(): Promise<ApiResponse<HealthReport>> {
    const report = await this.healthService.check();
    return { statusCode: HttpStatus.OK, data: report };
  }
}
