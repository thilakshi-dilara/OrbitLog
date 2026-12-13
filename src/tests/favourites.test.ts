import AsyncStorage from '@react-native-async-storage/async-storage';

import { registerAccount, signIn, signOut } from '../features/auth/authThunks';
import type { RegisterFormValues } from '../features/auth/validation';
import { deleteJournalEntry, saveJournalEntry, toggleFavourite } from '../features/favourites/favouritesThunks';
import { favouritesKey } from '../features/favourites/storage/favouritesStorage';
import { createAppStore } from '../store';
import {
  flushTimers,
  makeArticle,
  noDummyJsonUser,
  resetDeviceStorage,
  routeFetch,
  storedFiles,
} from './testUtils';

const account = (name: string): RegisterFormValues => ({
  firstName: name,
  lastName: 'Tester',
  username: name.toLowerCase(),
  email: `${name.toLowerCase()}@example.com`,
  password: 'Orbit12345',
  confirmPassword: 'Orbit12345',
});

async function signedInStore(name: string) {
  const store = createAppStore();
  const existing = await store.dispatch(signIn({ username: name.toLowerCase(), password: 'Orbit12345' }));
  if (signIn.rejected.match(existing)) {
    await store.dispatch(registerAccount(account(name)));
    await store.dispatch(signIn({ username: name.toLowerCase(), password: 'Orbit12345' }));
  }
  expect(store.getState().auth.status).toBe('signedIn');
  return store;
}

beforeEach(async () => {
  await resetDeviceStorage();
  routeFetch({ 'https://dummyjson.com/users/filter': noDummyJsonUser });
});
afterEach(flushTimers);

describe('favourites', () => {
  it('saves and removes an article, without duplicates', async () => {
    const store = await signedInStore('Nova');
    const article = makeArticle(1);

    await expect(store.dispatch(toggleFavourite(article)).unwrap()).resolves.toBe(true);
    expect(store.getState().favourites.items.map((item) => item.article.id)).toEqual([1]);

    await expect(store.dispatch(toggleFavourite(article)).unwrap()).resolves.toBe(false);
    expect(store.getState().favourites.items).toHaveLength(0);

    await store.dispatch(toggleFavourite(article));
    await store.dispatch(toggleFavourite(makeArticle(2)));
    expect(store.getState().favourites.items.map((item) => item.article.id)).toEqual([2, 1]);
  });

  it('persists across restarts and is restored after logout and sign-in', async () => {
    const store = await signedInStore('Nova');
    await store.dispatch(toggleFavourite(makeArticle(7, { title: 'Artemis update' })));
    await store.dispatch(signOut());
    expect(store.getState().favourites.items).toHaveLength(0); // cleared from memory

    const relaunched = await signedInStore('Nova');
    expect(relaunched.getState().favourites.items[0].article.title).toBe('Artemis update');
  });

  it("never shows one user's favourites to another user", async () => {
    const nova = await signedInStore('Nova');
    await nova.dispatch(toggleFavourite(makeArticle(11)));
    await nova.dispatch(signOut());

    const orion = await signedInStore('Orion');
    expect(orion.getState().favourites.items).toEqual([]);
    await orion.dispatch(toggleFavourite(makeArticle(22)));
    await orion.dispatch(signOut());

    const novaAgain = await signedInStore('Nova');
    expect(novaAgain.getState().favourites.items.map((item) => item.article.id)).toEqual([11]);
  });

  it('rolls back and reports an error when storage fails', async () => {
    const store = await signedInStore('Nova');
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));

    const result = await store.dispatch(toggleFavourite(makeArticle(3)));

    expect(toggleFavourite.rejected.match(result)).toBe(true);
    expect(result.payload).toMatch(/Could not save/);
    expect(store.getState().favourites.items).toHaveLength(0);
  });

  it('reports corrupted favourites instead of silently overwriting them', async () => {
    const store = await signedInStore('Nova');
    const ownerKey = store.getState().favourites.ownerKey ?? '';
    await store.dispatch(signOut());
    await AsyncStorage.setItem(favouritesKey(ownerKey), '{broken');

    const relaunched = await signedInStore('Nova');
    expect(relaunched.getState().favourites.status).toBe('error');
    await expect(relaunched.dispatch(toggleFavourite(makeArticle(1))).unwrap()).rejects.toBeDefined();
    expect(await AsyncStorage.getItem(favouritesKey(ownerKey))).toBe('{broken');
  });
});

describe('journal notes and photos', () => {
  it('saves a note and photo permanently and restores them after restart', async () => {
    const store = await signedInStore('Nova');
    const article = makeArticle(5);
    await store.dispatch(toggleFavourite(article));

    const saved = await store
      .dispatch(
        saveJournalEntry({
          article,
          note: '  Watched this launch live!  ',
          photo: { kind: 'replace', sourceUri: 'file:///cache/ImagePicker/picked.jpg' },
        }),
      )
      .unwrap();

    expect(saved.note).toBe('Watched this launch live!');
    expect(saved.photoUri).toMatch(/^file:\/\/\/documents\/journal-photos\/local-[\w-]+\/5-\d+\.jpg$/);
    expect(storedFiles.has(saved.photoUri ?? '')).toBe(true);
    await store.dispatch(signOut());

    const relaunched = await signedInStore('Nova');
    expect(relaunched.getState().favourites.items[0]).toMatchObject({
      note: 'Watched this launch live!',
      photoUri: saved.photoUri,
    });
  });

  it('deletes the old photo when it is replaced or removed', async () => {
    const store = await signedInStore('Nova');
    const article = makeArticle(6);
    await store.dispatch(toggleFavourite(article));
    const first = await store
      .dispatch(saveJournalEntry({ article, note: 'one', photo: { kind: 'replace', sourceUri: 'file:///cache/ImagePicker/picked.jpg' } }))
      .unwrap();

    const second = await store
      .dispatch(saveJournalEntry({ article, note: 'two', photo: { kind: 'replace', sourceUri: 'file:///cache/ImagePicker/second.png' } }))
      .unwrap();
    expect(storedFiles.has(first.photoUri ?? '')).toBe(false);
    expect(second.photoUri).toMatch(/\.png$/);

    const kept = await store.dispatch(saveJournalEntry({ article, note: 'three', photo: { kind: 'keep' } })).unwrap();
    expect(kept.photoUri).toBe(second.photoUri);

    await store.dispatch(deleteJournalEntry(article.id));
    expect(storedFiles.has(second.photoUri ?? '')).toBe(false);
    expect(store.getState().favourites.items[0]).toMatchObject({ article: { id: 6 } });
    expect(store.getState().favourites.items[0].note).toBeUndefined();
  });

  it('removes the photo file when the favourite itself is removed', async () => {
    const store = await signedInStore('Nova');
    const article = makeArticle(8);
    await store.dispatch(toggleFavourite(article));
    const saved = await store
      .dispatch(saveJournalEntry({ article, note: '', photo: { kind: 'replace', sourceUri: 'file:///cache/ImagePicker/picked.jpg' } }))
      .unwrap();

    await store.dispatch(toggleFavourite(article));

    expect(storedFiles.has(saved.photoUri ?? '')).toBe(false);
  });

  it('cleans up the copied photo if saving the entry fails', async () => {
    const store = await signedInStore('Nova');
    const article = makeArticle(9);
    await store.dispatch(toggleFavourite(article));
    const before = new Set(storedFiles);
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));

    const result = await store.dispatch(
      saveJournalEntry({ article, note: 'x', photo: { kind: 'replace', sourceUri: 'file:///cache/ImagePicker/picked.jpg' } }),
    );

    expect(saveJournalEntry.rejected.match(result)).toBe(true);
    expect(new Set(storedFiles)).toEqual(before);
  });
});
