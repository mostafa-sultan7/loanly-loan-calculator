import type { SQLiteDatabase } from 'expo-sqlite';

import { runMigrations } from './migrate';

const migrations = [
  async (db: SQLiteDatabase) => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS loan_calculations (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        currency TEXT NOT NULL,
        principal INTEGER NOT NULL CHECK (principal > 0),
        annual_interest_rate REAL NOT NULL CHECK (annual_interest_rate >= 0),
        duration_months INTEGER NOT NULL CHECK (duration_months > 0),
        interest_type TEXT NOT NULL CHECK (interest_type IN ('reducing','flat')),
        payment_frequency TEXT NOT NULL CHECK (payment_frequency IN ('monthly','biweekly','weekly','quarterly')),
        down_payment INTEGER NOT NULL DEFAULT 0,
        extra_payment INTEGER NOT NULL DEFAULT 0,
        start_date TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  },
];

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await runMigrations(db, migrations);
}
