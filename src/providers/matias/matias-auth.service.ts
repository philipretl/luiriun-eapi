import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MatiasConfig } from '../../config/configuration';

/**
 * Autenticación de Matias mediante **Personal Access Token (PAT)**.
 *
 * Decisión guiada (auditoría 2026-07-28): el PAT estático (recomendado por Matias
 * para server-to-server) se lee de `MATIAS_ACCESS_TOKEN`. No hay flujo de login
 * ni renovación automática; el operador rota el PAT cuando caduca (1–90 días).
 *
 * Se aísla en un servicio propio (paralelo a {@link FactusAuthService}) para que,
 * si se decidiera migrar a login OAuth con auto-renovación, solo cambie esta
 * pieza sin tocar el provider.
 */
@Injectable()
export class MatiasAuthService {
  private readonly cfg: MatiasConfig;

  constructor(private readonly config: ConfigService) {
    this.cfg = this.config.getOrThrow<MatiasConfig>('matias');
  }

  getToken(): string {
    if (!this.cfg.accessToken) {
      throw new InternalServerErrorException(
        'Matias no está configurado: falta MATIAS_ACCESS_TOKEN',
      );
    }
    return this.cfg.accessToken;
  }
}
