import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import type { DeadlineTask } from '../types';
import { CloudError, createCloudStore } from './cloudStore';

interface FakeOptions {
  row?: { tasks: unknown } | null;
  selectError?: boolean;
  insertError?: boolean;
  saveError?: boolean;
}

function fakeClient(options: FakeOptions = {}) {
  const inserts: unknown[] = [];
  const upserts: unknown[] = [];
  const removeChannel = vi.fn();
  const client = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: options.row ?? null,
            error: options.selectError ? { message: 'select failed', code: 'x' } : null,
          }),
        }),
      }),
      insert: async (row: unknown) => {
        inserts.push(row);
        return {
          error: options.insertError ? { message: 'insert failed', code: 'x' } : null,
        };
      },
      upsert: async (row: unknown) => {
        upserts.push(row);
        return { error: options.saveError ? { message: 'save failed', code: 'x' } : null };
      },
    }),
    channel: () => ({
      on: () => ({ subscribe: () => {} }),
    }),
    removeChannel,
  } as unknown as SupabaseClient;
  return { client, inserts, upserts, removeChannel };
}

const deadline: DeadlineTask = {
  id: 'd1',
  kind: 'deadline',
  title: 'Dentist',
  date: '2026-12-12',
  done: false,
  createdAt: '2026-12-12T00:00:00.000Z',
};

describe('cloudStore', () => {
  it('loads a valid task document', async () => {
    const { client } = fakeClient({ row: { tasks: [deadline] } });
    const store = createCloudStore(client);
    await expect(store.load('user-1')).resolves.toEqual([deadline]);
  });

  it('creates an empty row on first load', async () => {
    const { client, inserts } = fakeClient({ row: null });
    const store = createCloudStore(client);
    await expect(store.load('user-1')).resolves.toEqual([]);
    expect(inserts).toEqual([{ user_id: 'user-1', tasks: [] }]);
  });

  it('rejects unreadable cloud documents instead of returning empty tasks', async () => {
    const { client } = fakeClient({ row: { tasks: [{ kind: 'deadline' }] } });
    const store = createCloudStore(client);
    await expect(store.load('user-1')).rejects.toMatchObject({
      name: 'CloudError',
      code: 'schema',
    } satisfies Partial<CloudError>);
  });

  it('saves the document with the owner id', async () => {
    const { client, upserts } = fakeClient();
    const store = createCloudStore(client);
    await store.save('user-1', [deadline]);
    expect(upserts).toHaveLength(1);
    expect(upserts[0]).toMatchObject({ user_id: 'user-1', tasks: [deadline] });
  });

  it('exposes save and load errors', async () => {
    const { client } = fakeClient({ saveError: true });
    const store = createCloudStore(client);
    await expect(store.save('user-1', [])).rejects.toBeInstanceOf(CloudError);
  });

  it('unsubscribes the realtime channel', () => {
    const { client, removeChannel } = fakeClient();
    const store = createCloudStore(client);
    const unsubscribe = store.subscribe('user-1', () => {});
    unsubscribe();
    expect(removeChannel).toHaveBeenCalledTimes(1);
  });
});
