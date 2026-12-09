/*
==========================================================
 CODIFY - INDEXEDDB DATABASE
 File: database.js

 FEATURES:
 1. Create local IndexedDB database
 2. Create storage object store
 3. Import existing localStorage data
 4. Preserve existing Codify data
 5. Prepare for database migration
==========================================================
*/

const CodifyDatabase = (() => {
  const DB_NAME = "CodifyDB";
  const DB_VERSION = 1;
  const STORE_NAME = "storage";

  let database = null;

  // Open or create the database.
  function open() {
    return new Promise((resolve, reject) => {
      if (database) {
        resolve(database);
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, {
            keyPath: "key",
          });
        }
      };

      request.onsuccess = (event) => {
        database = event.target.result;

        database.onversionchange = () => {
          database.close();
          database = null;
        };

        console.log("Codify IndexedDB connected.");

        resolve(database);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  // Save one item.
  async function set(key, value) {
    const db = await open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");

      transaction.objectStore(STORE_NAME).put({
        key,
        value,
        updatedAt: new Date().toISOString(),
      });

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  // Retrieve one item.
  async function get(key) {
    const db = await open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(key);

      request.onsuccess = () => {
        resolve(request.result ? request.result.value : null);
      };

      request.onerror = () => reject(request.error);
    });
  }

  // Retrieve all items.
  async function getAll() {
    const db = await open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  // Import existing Codify localStorage records.
  async function migrateFromLocalStorage() {
    await open();

    let imported = 0;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);

      if (!key || !key.startsWith("codify")) {
        continue;
      }

      const existing = await get(key);

      // Do not overwrite existing IndexedDB records.
      if (existing !== null) {
        continue;
      }

      const rawValue = localStorage.getItem(key);

      let value;

      try {
        value = JSON.parse(rawValue);
      } catch {
        value = rawValue;
      }

      await set(key, value);
      imported++;
    }

    console.log(`Codify migration completed. ${imported} records imported.`);

    return imported;
  }

  // Delete one record.
  async function remove(key) {
    const db = await open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");

      transaction.objectStore(STORE_NAME).delete(key);

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  // Initialize database.
  async function initialize() {
    try {
      await open();
      await migrateFromLocalStorage();

      console.log("Codify local database initialized.");

      return true;
    } catch (error) {
      console.error("Codify database initialization failed:", error);
      return false;
    }
  }

  return {
    open,
    initialize,
    set,
    get,
    getAll,
    remove,
    migrateFromLocalStorage,
  };
})();
