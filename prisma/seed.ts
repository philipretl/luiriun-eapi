/**
 * Seed base del microservicio.
 * En Fase 4 se poblarán aquí (o vía /catalogs/sync) los catálogos del proveedor.
 * Por ahora sirve como punto de entrada verificable del pipeline de datos.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  // Placeholder: los catálogos se sincronizan desde el proveedor en Fase 4.
  // eslint-disable-next-line no-console
  console.log('[seed] nada que sembrar todavía (catálogos llegan en Fase 4).');
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
