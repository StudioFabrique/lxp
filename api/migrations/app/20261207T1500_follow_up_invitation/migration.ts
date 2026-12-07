#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/2f8615900c3a84209362d11fed07e7aaba3012c21350d50e6c73988c4e311817/contract';
import endContract from '../../snapshots/2f8615900c3a84209362d11fed07e7aaba3012c21350d50e6c73988c4e311817/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/de765c931a0daf02343b31d1affd299e85fc7bb38d14b534ae8f2e6309015524/contract';
import startContract from '../../snapshots/de765c931a0daf02343b31d1affd299e85fc7bb38d14b534ae8f2e6309015524/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'FollowUpInvitation',
        columns: [
          col('answeredAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-string@1' } }),
          col('answers', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('attemptCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('formId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lastAttemptAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-string@1' } }),
          col('lastError', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('nextAttemptAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('sentAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-string@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('pending'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('studentId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'FollowUpInvitation',
        constraint: 'FollowUpInvitation_formId_studentId_key',
        columns: ['formId', 'studentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'FollowUpInvitation',
        index: 'FollowUpInvitation_due',
        columns: ['status', 'nextAttemptAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'FollowUpInvitation',
        index: 'FollowUpInvitation_formId_idx_3c13a9fa',
        columns: ['formId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'FollowUpInvitation',
        index: 'FollowUpInvitation_studentId_idx_bf255322',
        columns: ['studentId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'FollowUpInvitation',
        foreignKey: {
          name: 'FollowUpInvitation_formId_fkey',
          columns: ['formId'],
          references: { schema: 'public', table: 'FollowUpForm', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'FollowUpInvitation',
        foreignKey: {
          name: 'FollowUpInvitation_studentId_fkey',
          columns: ['studentId'],
          references: { schema: 'public', table: 'Student', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
