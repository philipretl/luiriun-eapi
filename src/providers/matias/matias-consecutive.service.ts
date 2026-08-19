import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'nestjs-prisma';

/**
 * Asignador de **consecutivos** de Matias, persistido y atómico.
 *
 * Decisión guiada (auditoría 2026-07-28): a diferencia de Factus (que numera por
 * `numbering_range_id` resuelto en el servidor del proveedor), Matias exige el
 * `document_number` en el request. El microservicio lo lleva por
 * `(tenant, tipoDocumento, prefijo)` en la tabla `matias_consecutives`.
 *
 * Atomicidad: dentro de una transacción se garantiza la existencia de la fila
 * (`upsert` sin efecto sobre el contador) y luego se incrementa con un `update`
 * atómico (`increment`), que en MySQL compila a `SET current = current + 1` bajo
 * bloqueo de fila. Así dos jobs concurrentes obtienen números distintos.
 *
 * Nota (tradeoff documentado): el número se consume al construir la petición; si
 * la emisión falla luego, puede quedar un hueco en la secuencia. Es aceptable en
 * sandbox y para la mayoría de resoluciones DIAN; una reserva con confirmación
 * diferida quedaría como evolución futura.
 */
@Injectable()
export class MatiasConsecutiveService {
  private readonly logger = new Logger(MatiasConsecutiveService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Reserva y devuelve el siguiente `document_number` para la combinación dada.
   * `startAt` es el primer número a emitir (por defecto 1); en el primer uso la
   * fila se crea con `current = startAt - 1` y se incrementa a `startAt`.
   */
  async next(
    tenantId: string,
    documentType: string,
    prefix: string,
    startAt: number,
  ): Promise<number> {
    const where = {
      tenantId_documentType_prefix: { tenantId, documentType, prefix },
    };
    const current = await this.prisma.$transaction(async (tx) => {
      await tx.matiasConsecutive.upsert({
        where,
        create: {
          tenantId,
          documentType,
          prefix,
          current: Math.max(0, startAt - 1),
        },
        update: {},
      });
      const updated = await tx.matiasConsecutive.update({
        where,
        data: { current: { increment: 1 } },
      });
      return updated.current;
    });
    this.logger.debug(
      `Consecutivo Matias ${documentType}/${prefix} para ${tenantId}: ${current}`,
    );
    return current;
  }
}
