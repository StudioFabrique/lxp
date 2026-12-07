#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/9387d967379bb260590e17f8377e331201294e0f441420aea1ad5d1e9a9e5b49/contract';
import endContract from '../../snapshots/9387d967379bb260590e17f8377e331201294e0f441420aea1ad5d1e9a9e5b49/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/dae3340eb8f66c82e5140f379b40427a8fed799abe03f86d4c40fd6988a81f93/contract';
import startContract from '../../snapshots/dae3340eb8f66c82e5140f379b40427a8fed799abe03f86d4c40fd6988a81f93/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'FollowUpForm',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('parcoursId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'FollowUpQuestion',
        columns: [
          col('choices', 'text[]', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('formId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('label', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('order', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'FollowUpQuestion_choices_elem_not_null_b3322847',
            'array_position("choices", NULL) IS NULL',
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'FollowUpForm',
        constraint: 'FollowUpForm_parcoursId_key',
        columns: ['parcoursId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'FollowUpQuestion',
        index: 'FollowUpQuestion_formId_idx_3c13a9fa',
        columns: ['formId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'FollowUpForm',
        foreignKey: {
          name: 'FollowUpForm_parcoursId_fkey',
          columns: ['parcoursId'],
          references: { schema: 'public', table: 'Parcours', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'FollowUpQuestion',
        foreignKey: {
          name: 'FollowUpQuestion_formId_fkey',
          columns: ['formId'],
          references: { schema: 'public', table: 'FollowUpForm', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
