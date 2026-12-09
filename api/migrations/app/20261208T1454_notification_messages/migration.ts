#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0003168f670c640816a48d3c462529f4ae11c461dcbe06291c253ca69f69e2ea/contract';
import endContract from '../../snapshots/0003168f670c640816a48d3c462529f4ae11c461dcbe06291c253ca69f69e2ea/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/2f8615900c3a84209362d11fed07e7aaba3012c21350d50e6c73988c4e311817/contract';
import startContract from '../../snapshots/2f8615900c3a84209362d11fed07e7aaba3012c21350d50e6c73988c4e311817/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'NotificationDelivery',
        columns: [
          col('attemptCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lastError', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('messageId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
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
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'NotificationMessage',
        columns: [
          col('audience', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('body', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('formationTitle', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('groupIdMdb', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('groupName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('parcoursId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('parcoursTitle', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('senderId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('senderName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('subject', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'NotificationTemplate',
        columns: [
          col('authorId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('body', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isShared', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('subject', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'NotificationDelivery',
        constraint: 'NotificationDelivery_messageId_userId_key',
        columns: ['messageId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'NotificationDelivery',
        index: 'NotificationDelivery_due',
        columns: ['status', 'nextAttemptAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'NotificationDelivery',
        index: 'NotificationDelivery_messageId_idx_3cdded8d',
        columns: ['messageId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'NotificationDelivery',
        index: 'NotificationDelivery_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'NotificationMessage',
        index: 'NotificationMessage_parcoursId_idx_86f41ed4',
        columns: ['parcoursId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'NotificationMessage',
        index: 'NotificationMessage_senderId_idx_4689c490',
        columns: ['senderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'NotificationTemplate',
        index: 'NotificationTemplate_authorId_idx_e47547ed',
        columns: ['authorId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'NotificationDelivery',
        foreignKey: {
          name: 'NotificationDelivery_messageId_fkey',
          columns: ['messageId'],
          references: { schema: 'public', table: 'NotificationMessage', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
