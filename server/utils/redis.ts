import { Redis } from 'ioredis';
require('dotenv').config();

type StoredEntry = {
    value: string;
    expiresAt: number | null;
};

class InMemoryRedis {
    private store = new Map<string, StoredEntry>();

    private readEntry(key: string): StoredEntry | null {
        const entry = this.store.get(key);
        if (!entry) return null;
        if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
            this.store.delete(key);
            return null;
        }
        return entry;
    }

    async get(key: string): Promise<string | null> {
        return this.readEntry(key)?.value ?? null;
    }

    async set(key: string, value: string | number, mode?: string, durationSeconds?: number): Promise<'OK'> {
        let expiresAt: number | null = null;
        if (mode === 'EX' && typeof durationSeconds === 'number') {
            expiresAt = Date.now() + durationSeconds * 1000;
        }
        this.store.set(key, { value: String(value), expiresAt });
        return 'OK';
    }

    async del(...keys: string[]): Promise<number> {
        let deleted = 0;
        for (const key of keys) {
            if (this.store.delete(key)) deleted += 1;
        }
        return deleted;
    }

    async incr(key: string): Promise<number> {
        const entry = this.readEntry(key);
        const current = entry ? parseInt(entry.value, 10) || 0 : 0;
        const next = current + 1;
        this.store.set(key, { value: String(next), expiresAt: entry?.expiresAt ?? null });
        return next;
    }

    async expire(key: string, seconds: number): Promise<number> {
        const entry = this.readEntry(key);
        if (!entry) return 0;
        entry.expiresAt = Date.now() + seconds * 1000;
        return 1;
    }
}

const createRedisClient = (): Redis | InMemoryRedis => {
    const redisUrl = process.env.REDIS_URL?.trim();

    if (!redisUrl || redisUrl === 'memory') {
        console.log('Redis in-memory fallback enabled (local dev)');
        return new InMemoryRedis();
    }

    console.log('Redis is connected');
    return new Redis(redisUrl);
};

export const redis = createRedisClient();
