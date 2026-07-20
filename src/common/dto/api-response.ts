/**
 * Standard response envelope (same as luriun-api).
 * Single: { statusCode, data }. Lists: { statusCode, data: { items, meta } }.
 */
export interface ApiResponse<T> {
  statusCode: number;
  message?: string;
  data: T;
}

export interface PaginationMeta {
  total?: number;
  nextCursor?: string | null;
  hasNextPage: boolean;
}

export interface PaginatedData<T> {
  items: T[];
  meta: PaginationMeta;
}
