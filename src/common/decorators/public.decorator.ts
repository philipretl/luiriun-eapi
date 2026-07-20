import { SetMetadata } from '@nestjs/common';

/** Marks a route as public (bypasses the S2sAuthGuard). */
export const PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(PUBLIC_KEY, true);
