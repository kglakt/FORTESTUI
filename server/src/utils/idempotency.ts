type Entry = { expiresAt: number };

export class IdempotencyStore {
    private map = new Map<string, Entry>();

    constructor(private ttlMs: number) { }

    has(key: string): boolean {
        this.sweep();
        const e = this.map.get(key);
        return !!e && e.expiresAt > Date.now();
    }

    add(key: string) {
        this.sweep();
        this.map.set(key, { expiresAt: Date.now() + this.ttlMs });
    }

    private sweep() {
        const now = Date.now();
        for (const [k, v] of this.map.entries()) {
            if (v.expiresAt <= now) this.map.delete(k);
        }
    }
}
