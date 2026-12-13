let database: Promise<IDBDatabase> | undefined;

function openDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("game-learning", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("state");
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        database = undefined;
      };
      resolve(db);
    };
    request.onerror = () => {
      database = undefined;
      reject(request.error);
    };
  });
  return database;
}

export async function browserState(name: string, value?: string | null) {
  const db = await openDatabase();
  const reading = value === undefined;
  return new Promise<string | null>((resolve, reject) => {
    const transaction = db.transaction(
      "state",
      reading ? "readonly" : "readwrite",
    );
    const store = transaction.objectStore("state");
    const request = reading
      ? store.get(name)
      : value === null
        ? store.delete(name)
        : store.put(value, name);
    transaction.oncomplete = () =>
      resolve(reading ? (request.result ?? null) : null);
    transaction.onabort = () => reject(transaction.error ?? request.error);
    transaction.onerror = () => reject(transaction.error ?? request.error);
  });
}
