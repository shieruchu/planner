import type { SupabaseClient } from '@supabase/supabase-js';
import type { Task } from '../types';
import { parseTaskList } from './storage';
import { supabase } from './supabase';

export type CloudErrorCode = 'network' | 'schema' | 'auth';

export class CloudError extends Error {
  readonly code: CloudErrorCode;

  constructor(code: CloudErrorCode, message: string) {
    super(message);
    this.name = 'CloudError';
    this.code = code;
  }
}

export interface CloudStore {
  load(userId: string): Promise<Task[]>;
  save(userId: string, tasks: Task[]): Promise<void>;
  subscribe(userId: string, onChange: () => void, onStatus?: (status: string) => void): () => void;
}

/**
 * One JSONB document per user keeps the existing Task[] schema and all pure
 * rules unchanged. RLS, not the client, enforces the owner.
 */
export function createCloudStore(client: SupabaseClient): CloudStore {
  return {
    async load(userId) {
      const { data, error } = await client
        .from('planner_state')
        .select('tasks')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw new CloudError('network', error.message);

      if (!data) {
        const { error: insertError } = await client
          .from('planner_state')
          .insert({ user_id: userId, tasks: [] });
        if (insertError && insertError.code !== '23505') {
          throw new CloudError('network', insertError.message);
        }
        if (!insertError) return [];

        // Another tab created the row between select and insert.
        const retry = await client
          .from('planner_state')
          .select('tasks')
          .eq('user_id', userId)
          .maybeSingle();
        if (retry.error) throw new CloudError('network', retry.error.message);
        if (!retry.data) throw new CloudError('network', 'Planner row is missing.');
        const retried = parseTaskList(retry.data.tasks);
        if (!retried) throw new CloudError('schema', 'Stored planner data is unreadable.');
        return retried;
      }

      const parsed = parseTaskList(data.tasks);
      if (!parsed) throw new CloudError('schema', 'Stored planner data is unreadable.');
      return parsed;
    },

    async save(userId, tasks) {
      const { error } = await client
        .from('planner_state')
        .upsert(
          { user_id: userId, tasks, updated_at: new Date().toISOString() },
          { onConflict: 'user_id' },
        );
      if (error) throw new CloudError('network', error.message);
    },

    subscribe(userId, onChange, onStatus) {
      const channel = client
        .channel(`planner_state:${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'planner_state',
            filter: `user_id=eq.${userId}`,
          },
          () => onChange(),
        )
        .subscribe((status) => onStatus?.(status));
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export const cloudStore: CloudStore | null = supabase ? createCloudStore(supabase) : null;
