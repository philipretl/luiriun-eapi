import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreditNoteService } from './credit-note.service';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto';
import { CreditNoteResponseDto } from './dto/credit-note-response.dto';
import { CursorPaginationDto } from '../common/dto/cursor-pagination.dto';
import { ApiResponse, PaginatedData } from '../common/dto/api-response';

@ApiTags('credit-notes')
@ApiBearerAuth('s2s')
@Controller('credit-notes')
export class CreditNoteController {
  constructor(private readonly creditNoteService: CreditNoteService) {}

  @Post()
  @ApiOperation({ summary: 'Issue a credit note (async, returns 202)' })
  @HttpCode(HttpStatus.ACCEPTED)
  async create(
    @Body() dto: CreateCreditNoteDto,
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ): Promise<
    ApiResponse<{ id: string; status: string; deduplicated: boolean }>
  > {
    const key = idempotencyKey || `${dto.tenantId}:${dto.referenceCode}`;
    const result = await this.creditNoteService.enqueue(dto, key);
    return { statusCode: HttpStatus.ACCEPTED, data: result };
  }

  @Get()
  @ApiOperation({ summary: 'List credit notes (cursor pagination)' })
  async list(
    @Query() pagination: CursorPaginationDto,
  ): Promise<ApiResponse<PaginatedData<CreditNoteResponseDto>>> {
    const items = await this.creditNoteService.list(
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
  @ApiOperation({ summary: 'Get a credit note by id (status/result)' })
  async findById(
    @Param('id') id: string,
  ): Promise<ApiResponse<CreditNoteResponseDto>> {
    const creditNote = await this.creditNoteService.findById(id);
    return { statusCode: HttpStatus.OK, data: creditNote };
  }
}
