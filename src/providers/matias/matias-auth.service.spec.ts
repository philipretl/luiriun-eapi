import { InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MatiasConfig } from '../../config/configuration';
import { MatiasAuthService } from './matias-auth.service';

const makeConfig = (matias: Partial<MatiasConfig>): ConfigService =>
  ({
    getOrThrow: () => matias as MatiasConfig,
  }) as unknown as ConfigService;

describe('MatiasAuthService', () => {
  it('returns the configured Personal Access Token', () => {
    const service = new MatiasAuthService(makeConfig({ accessToken: 'pat-123' }));
    expect(service.getToken()).toBe('pat-123');
  });

  it('throws when the access token is not configured', () => {
    const service = new MatiasAuthService(makeConfig({ accessToken: undefined }));
    expect(() => service.getToken()).toThrow(InternalServerErrorException);
    expect(() => service.getToken()).toThrow(/MATIAS_ACCESS_TOKEN/);
  });
});
