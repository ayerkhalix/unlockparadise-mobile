type Store = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
};
type Manifest = { generation: string; count: number };
const chunkSize = 480;

/** Chunked SecureStore values support full sessions; publish the manifest last. */
export function createSecureStorage(store: Store, randomId: () => string) {
  const pending = new Map<string, Promise<unknown>>();
  function serialize<T>(key: string, operation: () => Promise<T>): Promise<T> {
    if (!/^[a-zA-Z0-9._-]+$/.test(key))
      return Promise.reject(new Error("Invalid storage key."));
    const previous = pending.get(key) || Promise.resolve();
    const next = previous.catch(() => {}).then(operation);
    pending.set(key, next);
    return next.finally(() => {
      if (pending.get(key) === next) pending.delete(key);
    });
  }
  async function manifest(key: string): Promise<Manifest | null> {
    const value = await store.getItemAsync(`${key}.manifest`);
    if (!value) return null;
    const parsed = JSON.parse(value) as Manifest;
    if (
      !/^[a-zA-Z0-9-]+$/.test(parsed.generation) ||
      !Number.isInteger(parsed.count) ||
      parsed.count < 1 ||
      parsed.count > 512
    )
      throw new Error("Invalid stored session.");
    return parsed;
  }
  async function cleanup(key: string, value: Manifest | null) {
    if (value)
      await Promise.allSettled(
        Array.from({ length: value.count }, (_, i) =>
          store.deleteItemAsync(`${key}.${value.generation}.${i}`),
        ),
      );
  }
  return {
    getItem(key: string) {
      return serialize(key, async () => {
        const current = await manifest(key);
        if (!current) return null;
        const chunks = await Promise.all(
          Array.from({ length: current.count }, (_, i) =>
            store.getItemAsync(`${key}.${current.generation}.${i}`),
          ),
        );
        if (chunks.some((chunk) => chunk === null))
          throw new Error("Stored session is incomplete.");
        return chunks.join("");
      });
    },
    setItem(key: string, value: string) {
      return serialize(key, async () => {
        const previous = await manifest(key);
        const characters = Array.from(value);
        const next = {
          generation: randomId(),
          count: Math.max(1, Math.ceil(characters.length / chunkSize)),
        };
        if (next.count > 512) throw new Error("Session is too large.");
        try {
          for (let i = 0; i < next.count; i++)
            await store.setItemAsync(
              `${key}.${next.generation}.${i}`,
              characters.slice(i * chunkSize, (i + 1) * chunkSize).join(""),
            );
          await store.setItemAsync(`${key}.manifest`, JSON.stringify(next));
        } catch (error) {
          await cleanup(key, next);
          throw error;
        }
        await cleanup(key, previous);
      });
    },
    removeItem(key: string) {
      return serialize(key, async () => {
        const current = await manifest(key);
        await store.deleteItemAsync(`${key}.manifest`);
        await cleanup(key, current);
      });
    },
  };
}
