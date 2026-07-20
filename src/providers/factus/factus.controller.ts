import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FactusProvider } from './factus.provider';
import { ApiResponse } from '../../common/dto/api-response';

/**
 * Factus-specific helper endpoints (account catalogs).
 * Useful for discovering the valid `numbering_range_id` before issuing.
 */
@ApiTags('factus')
@ApiBearerAuth('s2s')
@Controller('factus')
export class FactusController {
  constructor(private readonly factus: FactusProvider) {}

  @Get('numbering-ranges')
  async numberingRanges(): Promise<ApiResponse<unknown>> {
    const data = await this.factus.listNumberingRanges();
    return { statusCode: HttpStatus.OK, data };
  }
}
