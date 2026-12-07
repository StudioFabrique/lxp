#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/9387d967379bb260590e17f8377e331201294e0f441420aea1ad5d1e9a9e5b49/contract';
import startContract from '../../snapshots/9387d967379bb260590e17f8377e331201294e0f441420aea1ad5d1e9a9e5b49/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/de765c931a0daf02343b31d1affd299e85fc7bb38d14b534ae8f2e6309015524/contract';
import endContract from '../../snapshots/de765c931a0daf02343b31d1affd299e85fc7bb38d14b534ae8f2e6309015524/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'FollowUpForm',
        column: col('sendDelay', 'text', {
          notNull: true,
          default: lit('immediate'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
