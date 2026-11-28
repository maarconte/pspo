import { beforeEach, describe, expect, it, vi } from 'vitest';

const fs = vi.hoisted(() => ({
  sessions: [] as { uid: string | null; timestamp: number; env?: string }[],
  clientUids: [] as string[],
  count: 0,
}));

vi.mock('../../../lib/firebase/firestore', () => ({ db: {} }));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db: unknown, name: string) => ({ kind: 'collection', name })),
  collectionGroup: vi.fn((_db: unknown, name: string) => ({ kind: 'group', name })),
  where: vi.fn((field: string, op: string, value: unknown) => ({ field, op, value })),
  query: vi.fn((ref: { kind: string; name: string }, ...constraints: unknown[]) => ({ ...ref, constraints })),
  doc: vi.fn(),
  onSnapshot: vi.fn(),
  Timestamp: { fromDate: vi.fn((date: Date) => ({ toDate: () => date })) },
  getCountFromServer: vi.fn(async () => ({ data: () => ({ count: fs.count }) })),
  getDocs: vi.fn(async (q: { kind: string; name: string }) => {
    if (q.kind === 'group') {
      return {
        docs: fs.sessions.map((s) => ({
          ref: { parent: { parent: s.uid ? { id: s.uid } : null } },
          get: (field: 'timestamp' | 'env') => s[field],
        })),
      };
    }
    return { docs: fs.clientUids.map((id) => ({ id })) };
  }),
}));

import { getCountFromServer, query, where } from 'firebase/firestore';
import { getCollectionCount, getQuizTimestampsBetween } from './dashboard.api';

describe('dashboard api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fs.sessions = [];
    fs.clientUids = [];
  });

  it('counts only "client" (User) accounts', async () => {
    fs.count = 36;
    expect(await getCollectionCount('users')).toBe(36);
    expect(where).toHaveBeenCalledWith('role', '==', 'client');
    expect(getCountFromServer).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'users', constraints: [{ field: 'role', op: '==', value: 'client' }] }),
    );
  });

  it('counts questions and modules without a role filter', async () => {
    fs.count = 120;
    expect(await getCollectionCount('questions')).toBe(120);
    expect(query).not.toHaveBeenCalled();
  });

  it('drops quiz sessions of teacher, dev and doc-less accounts', async () => {
    fs.clientUids = ['student1', 'student2'];
    // Tagged "dev" because tests run as a dev build (see the env test below).
    fs.sessions = [
      { uid: 'student1', timestamp: 1, env: 'dev' },
      { uid: 'student2', timestamp: 2, env: 'dev' },
      { uid: 'teacher', timestamp: 3, env: 'dev' },
      { uid: 'dev', timestamp: 4, env: 'dev' },
      { uid: null, timestamp: 5, env: 'dev' },
    ];
    expect(await getQuizTimestampsBetween(new Date(0), new Date(10))).toEqual([1, 2]);
  });

  it('still drops sessions of another environment', async () => {
    fs.clientUids = ['student1'];
    fs.sessions = [
      { uid: 'student1', timestamp: 1, env: 'dev' },
      { uid: 'student1', timestamp: 2 },
    ];
    // Tests run as a dev build (import.meta.env.DEV): only "dev" sessions are kept.
    expect(await getQuizTimestampsBetween(new Date(0), new Date(10))).toEqual([1]);
  });
});
