import { db } from '../database/client.js';
import { auditLogs } from '../database/schema.js';
import type { AuditAction } from '@sms/shared';

export interface AuditEntry {
  userId: number | null;
  action: AuditAction;
  entity: string;
  entityId?: number | null;
  description?: string;
  meta?: Record<string, unknown> | null;
  ip?: string | null;
}

/** Persist an audit log entry. Failures are swallowed (audit must not break the request). */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      userId: entry.userId,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      description: entry.description ?? null,
      meta: entry.meta ?? null,
      ip: entry.ip ?? null,
    });
  } catch (err) {
    // Don't let audit failures crash the request; log instead.
    // eslint-disable-next-line no-console
    console.error('Failed to record audit log:', err);
  }
}
