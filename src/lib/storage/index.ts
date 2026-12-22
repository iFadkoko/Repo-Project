import { isStaticExport } from '@/lib/utils';
import { jsonAdapter } from './json-adapter';
import { isSqliteAvailable, sqliteAdapter } from './sqlite-adapter';
import { supabaseAdapter } from './supabase-adapter';
import type { StorageAdapter } from './types';

export type StorageDriverName = 'sqlite' | 'json' | 'supabase';

export function resolveStorageDriver(): StorageDriverName {
  if (isStaticExport()) return 'json';

  const raw = (process.env.STORAGE_DRIVER || 'sqlite').toLowerCase().trim();

  if (raw === 'json') return 'json';

  if (raw === 'supabase') {
    const hasUrl = Boolean(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
    const hasKey = Boolean(
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
    if (hasUrl && hasKey) return 'supabase';
    return isSqliteAvailable() ? 'sqlite' : 'json';
  }

  return isSqliteAvailable() ? 'sqlite' : 'json';
}

export function getStorageAdapter(): StorageAdapter {
  const driver = resolveStorageDriver();
  switch (driver) {
    case 'sqlite':
      return sqliteAdapter;
    case 'supabase':
      return supabaseAdapter;
    case 'json':
    default:
      return jsonAdapter;
  }
}

export { isSqliteAvailable, jsonAdapter, sqliteAdapter, supabaseAdapter };
export type { StorageAdapter } from './types';
