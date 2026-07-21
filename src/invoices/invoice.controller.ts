import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InvoiceService } from './invoice.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { InvoiceResponseDto } from './dto/invoice-response.dto';
import { CursorPaginationDto } from '../common/dto/cursor-pagination.dto';
import { ApiResponse, PaginatedData } from '../common/dto/api-response';

@ApiTags('invoices')
@ApiBearerAuth('s2s')
@Controller('invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Post()
  @ApiOperation({ summary: 'Issue an invoice (async, returns 202)' })
  @HttpCode(HttpStatus.ACCEPTED)
  async create(
    @Body() dto: CreateInvoiceDto,
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ): Promise<
    ApiResponse<{ id: string; status: string; deduplicated: boolean }>
  > {
    const key = idempotencyKey || `${dto.tenantId}:${dto.referenceCode}`;
    const result = await this.invoiceService.enqueue(dto, key);
    return { statusCode: HttpStatus.ACCEPTED, data: result };
  }

  @Get()
  @ApiOperation({ summary: 'List invoices (cursor pagination)' })
  async list(
    @Query() pagination: CursorPaginationDto,
  ): Promise<ApiResponse<PaginatedData<InvoiceResponseDto>>> {
    const items = await this.invoiceService.list(
      pagination.limit,
      pagination.cursor,
    );
    const nextCursor =
      items.length === pagination.limit ? items[items.length - 1].id : null;
    return {
      statusCode: HttpStatus.OK,
      data: { items, meta: { hasNextPage: nextCursor !== null, nextCursor } },
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an invoice by id (status/result)' })
  async findById(
    @Param('id') id: string,
  ): Promise<ApiResponse<InvoiceResponseDto>> {
    const invoice = await this.invoiceService.findById(id);
    return { statusCode: HttpStatus.OK, data: invoice };
  }

  @Delete(':id')
  @ApiOperation({
    summary:
      'Delete/cancel an invoice by id (only if not yet validated by DIAN). ' +
      'Cancels it at the provider and marks it CANCELLED locally.',
  })
  async delete(
    @Param('id') id: string,
  ): Promise<ApiResponse<InvoiceResponseDto>> {
    const invoice = await this.invoiceService.delete(id);
    return { statusCode: HttpStatus.OK, data: invoice };
  }
}
