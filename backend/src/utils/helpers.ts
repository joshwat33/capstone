import { Types } from 'mongoose';

/**
 * Priority matrix: rows = Impact, columns = Urgency
 * Matches ITIL best practices.
 *
 * LOW    × LOW    = LOW
 * LOW    × MEDIUM = LOW
 * LOW    × HIGH   = MEDIUM
 * LOW    × CRITICAL = MEDIUM
 * MEDIUM × LOW    = LOW
 * MEDIUM × MEDIUM = MEDIUM
 * MEDIUM × HIGH   = HIGH
 * MEDIUM × CRITICAL = HIGH
 * HIGH   × LOW    = MEDIUM
 * HIGH   × MEDIUM = HIGH
 * HIGH   × HIGH   = HIGH
 * HIGH   × CRITICAL = CRITICAL
 * CRITICAL × any  = CRITICAL
 */
const PRIORITY_MATRIX: Record<string, Record<string, string>> = {
  LOW: {
    LOW: 'LOW',
    MEDIUM: 'LOW',
    HIGH: 'MEDIUM',
    CRITICAL: 'MEDIUM',
  },
  MEDIUM: {
    LOW: 'LOW',
    MEDIUM: 'MEDIUM',
    HIGH: 'HIGH',
    CRITICAL: 'HIGH',
  },
  HIGH: {
    LOW: 'MEDIUM',
    MEDIUM: 'HIGH',
    HIGH: 'HIGH',
    CRITICAL: 'CRITICAL',
  },
  CRITICAL: {
    LOW: 'CRITICAL',
    MEDIUM: 'CRITICAL',
    HIGH: 'CRITICAL',
    CRITICAL: 'CRITICAL',
  },
};

export function calculatePriority(impact: string, urgency: string): string {
  return PRIORITY_MATRIX[impact]?.[urgency] ?? 'MEDIUM';
}

/**
 * Generates a ticket number of the form TKT-YYYYMMDD-XXXX
 * where XXXX is derived from the last 4 hex chars of a new ObjectId.
 */
export function generateTicketNumber(): string {
  const now = new Date();
  const date =
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0');
  const suffix = new Types.ObjectId().toHexString().slice(-6).toUpperCase();
  return `TKT-${date}-${suffix}`;
}

/** Converts a plain string ID to ObjectId safely */
export function toObjectId(id: string): Types.ObjectId {
  return new Types.ObjectId(id);
}
