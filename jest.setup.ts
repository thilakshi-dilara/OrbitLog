/* Global mocks for native modules that are unavailable in the Jest (Node) environment. */
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

/** In-memory SecureStore. Tests can inspect it through `__store`. */
jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    __store: store,
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

/** expo-crypto backed by Node's CSPRNG. */
jest.mock('expo-crypto', () => {
  const nodeCrypto = jest.requireActual('crypto');
  return {
    getRandomBytes: (count: number) => new Uint8Array(nodeCrypto.randomBytes(count)),
    randomUUID: () => nodeCrypto.randomUUID(),
  };
});

/**
 * Minimal in-memory expo-file-system (File / Directory / Paths) for journal-photo tests.
 * Tests can inspect stored files through `__files` (a Set of URIs).
 */
jest.mock('expo-file-system', () => {
  const files = new Set<string>(['file:///cache/ImagePicker/picked.jpg', 'file:///cache/ImagePicker/second.png']);
  const dirs = new Set<string>();
  const join = (parts: unknown[]) =>
    parts
      .map((part) => (typeof part === 'string' ? part : (part as { uri: string }).uri))
      .join('/')
      .replace(/^file:\/+/, 'FILE-SCHEME:')
      .replace(/\/{2,}/g, '/')
      .replace('FILE-SCHEME:', 'file:///')
      .replace(/\/$/, '');
  class Directory {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = `${join(parts)}/`;
    }
    get exists() {
      return dirs.has(this.uri);
    }
    create() {
      dirs.add(this.uri);
    }
  }
  class File {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    get exists() {
      return files.has(this.uri);
    }
    async copy(destination: File) {
      if (!files.has(this.uri)) throw new Error(`Missing source ${this.uri}`);
      files.add(destination.uri);
    }
    delete() {
      files.delete(this.uri);
    }
  }
  return { __files: files, File, Directory, Paths: { document: new Directory('file:///documents') } };
});
