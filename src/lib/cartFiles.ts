async function fileTransaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("dreamforge-cart-files", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("models");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction("models", mode);
      const request = run(transaction.objectStore("models"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error("Model storage was interrupted."));
    });
  } finally {
    db.close();
  }
}

export const saveCartFile = (id: string, file: File) => fileTransaction("readwrite", (store) => store.put(file, id));
export const getCartFile = (id: string) => fileTransaction<File | undefined>("readonly", (store) => store.get(id));
export const removeCartFile = (id: string) => fileTransaction("readwrite", (store) => store.delete(id));
