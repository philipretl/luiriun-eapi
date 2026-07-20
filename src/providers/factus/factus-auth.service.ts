import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { FactusConfig } from '../../config/configuration';
import { FactusTokenResponse } from './factus.types';

/**
 * Manages Factus's OAuth2 token (`password` grant).
 *
 * - Caches the access_token in memory until shortly before it expires.
 * - Refreshes with refresh_token when possible; if that fails, re-authenticates.
 * - Single-flight: concurrent calls share a single token-fetch promise
 *   (avoids an authentication storm).
 *
 * (In a multi-instance setup the cache can be moved to Redis; in a single
 * process the in-memory cache is sufficient and simpler.)
 */
@Injectable()
export class FactusAuthService {
  private readonly logger = new Logger(FactusAuthService.name);
  private readonly http: AxiosInstance;
  private readonly cfg: FactusConfig;

  private accessToken?: string;
  private refreshToken?: string;
  private expiresAt = 0;
  private inFlight?: Promise<string>;

  constructor(private readonly config: ConfigService) {
    this.cfg = this.config.getOrThrow<FactusConfig>('factus');
    this.http = axios.create({ baseURL: this.cfg.baseUrl, timeout: 20000 });
  }

  async getToken(): Promise<string> {
    const now = Date.now();
    if (this.accessToken && now < this.expiresAt - 30_000) {
      return this.accessToken;
    }
    if (this.inFlight) return this.inFlight;

    this.inFlight = this.fetchToken().finally(() => {
      this.inFlight = undefined;
    });
    return this.inFlight;
  }

  /** Forces re-authentication (e.g. after a 401). */
  invalidate(): void {
    this.accessToken = undefined;
    this.expiresAt = 0;
  }

  private assertConfigured(): void {
    const { baseUrl, clientId, clientSecret, username, password } = this.cfg;
    if (!baseUrl || !clientId || !clientSecret || !username || !password) {
      throw new InternalServerErrorException(
        'Factus no está configurado: faltan variables FACTUS_*',
      );
    }
  }

  private async fetchToken(): Promise<string> {
    this.assertConfigured();
    const body = new URLSearchParams();

    if (this.refreshToken) {
      body.set('grant_type', 'refresh_token');
      body.set('client_id', this.cfg.clientId!);
      body.set('client_secret', this.cfg.clientSecret!);
      body.set('refresh_token', this.refreshToken);
    } else {
      body.set('grant_type', 'password');
      body.set('client_id', this.cfg.clientId!);
      body.set('client_secret', this.cfg.clientSecret!);
      body.set('username', this.cfg.username!);
      body.set('password', this.cfg.password!);
    }

    try {
      return await this.requestToken(body);
    } catch (err) {
      // If the refresh fails, retry once with password.
      if (this.refreshToken) {
        this.logger.warn('Refresh de token Factus falló; re-autenticando.');
        this.refreshToken = undefined;
        return this.getToken();
      }
      throw err;
    }
  }

  private async requestToken(body: URLSearchParams): Promise<string> {
    const { data } = await this.http.post<FactusTokenResponse>(
      '/oauth/token',
      body.toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
      },
    );
    this.accessToken = data.access_token;
    this.refreshToken = data.refresh_token;
    this.expiresAt = Date.now() + data.expires_in * 1000;
    this.logger.log('Token de Factus obtenido/renovado.');
    return this.accessToken;
  }
}
