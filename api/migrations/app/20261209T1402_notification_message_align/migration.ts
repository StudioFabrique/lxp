#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0003168f670c640816a48d3c462529f4ae11c461dcbe06291c253ca69f69e2ea/contract';
import startContract from '../../snapshots/0003168f670c640816a48d3c462529f4ae11c461dcbe06291c253ca69f69e2ea/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/19761d24082b966d09f7892ebed4829d81b95e703bf59fe86ab897d2bb64a0fc/contract';
import endContract from '../../snapshots/19761d24082b966d09f7892ebed4829d81b95e703bf59fe86ab897d2bb64a0fc/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'NotificationMessage',
        column: col('bodyAlign', 'text', {
          notNull: true,
          default: lit('left'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
