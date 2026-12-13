import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

import { spaceflightApi } from '../features/articles/api/spaceflightApi';
import { ArticleDetailsScreen } from '../features/articles/screens/ArticleDetailsScreen';
import { registerAccount, signIn } from '../features/auth/authThunks';
import { saveJournalEntry, toggleFavourite } from '../features/favourites/favouritesThunks';
import { createAppStore } from '../store';
import { flushTimers, makeArticle, noDummyJsonUser, resetDeviceStorage, routeFetch } from './testUtils';

type Props = ComponentProps<typeof ArticleDetailsScreen>;

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, left: 0, right: 0, bottom: 0 } };

function makeNavigation() {
  return { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true } as unknown as Props['navigation'];
}

async function renderDetails(store: ReturnType<typeof createAppStore>, params: Props['route']['params']) {
  const navigation = makeNavigation();
  const route = { key: `details-${params.articleId}`, name: 'ArticleDetails', params } as Props['route'];
  await render(
    <Provider store={store}>
      <SafeAreaProvider initialMetrics={metrics}>
        <ArticleDetailsScreen navigation={navigation} route={route} />
      </SafeAreaProvider>
    </Provider>,
  );
  await act(flushTimers); // let the RTK Query request resolve
  return navigation;
}

async function signedInStore() {
  const store = createAppStore();
  await store.dispatch(
    registerAccount({
      firstName: 'Vera',
      lastName: 'Rubin',
      username: 'vera',
      email: 'vera@example.com',
      password: 'Galaxy2026',
      confirmPassword: 'Galaxy2026',
    }),
  );
  await store.dispatch(signIn({ username: 'vera', password: 'Galaxy2026' }));
  return store;
}

let currentStore: ReturnType<typeof createAppStore> | null = null;

beforeEach(resetDeviceStorage);
afterEach(async () => {
  currentStore?.dispatch(spaceflightApi.util.resetApiState());
  currentStore = null;
  await flushTimers();
});

describe('ArticleDetailsScreen', () => {
  it('shows the API data for the requested id, with source, author and actions', async () => {
    routeFetch({
      'https://dummyjson.com/users/filter': noDummyJsonUser,
      '/v4/articles/101/': () => ({
        status: 200,
        body: makeArticle(101, {
          title: 'Europa Clipper reaches cruise phase',
          news_site: 'NASA',
          summary: 'The spacecraft is healthy.',
          authors: [{ name: 'Jane Doe', socials: null }],
          launches: [{ launch_id: 'b40ee62a-db10-4eb0-bb00-2cfbf6d2a3eb', provider: 'Launch Library 2' }],
        }),
      }),
    });
    currentStore = await signedInStore();

    await renderDetails(currentStore, { articleId: 101 });

    expect(screen.getByText('Europa Clipper reaches cruise phase')).toBeTruthy();
    expect(screen.getByText('The spacecraft is healthy.')).toBeTruthy();
    expect(screen.getByText('By Jane Doe')).toBeTruthy();
    expect(screen.getByText(/Launch b40ee62a · Launch Library 2/)).toBeTruthy();
    expect(screen.getByLabelText('Read full article')).toBeTruthy();
    expect(screen.getByLabelText('Share article')).toBeTruthy();
  });

  it('never shows a stale preview that belongs to a different article', async () => {
    routeFetch({
      'https://dummyjson.com/users/filter': noDummyJsonUser,
      '/v4/articles/202/': () => ({ status: 200, body: makeArticle(202, { title: 'Article B from the API' }) }),
    });
    currentStore = await signedInStore();

    await renderDetails(currentStore, { articleId: 202, preview: makeArticle(201, { title: 'Article A' }) });

    expect(screen.queryByText('Article A')).toBeNull();
    expect(screen.getByText('Article B from the API')).toBeTruthy();
  });

  it('falls back to the saved copy when offline', async () => {
    routeFetch({ 'https://dummyjson.com/users/filter': noDummyJsonUser, 'spaceflightnewsapi.net': () => 'network-error' });
    currentStore = await signedInStore();
    await currentStore.dispatch(toggleFavourite(makeArticle(303, { title: 'Saved for offline reading' })));

    await renderDetails(currentStore, { articleId: 303 });

    expect(screen.getByText('Saved for offline reading')).toBeTruthy();
    expect(screen.getByText(/Showing a saved copy/)).toBeTruthy();
  });

  it('shows the personal note and opens the journal editor', async () => {
    routeFetch({ 'https://dummyjson.com/users/filter': noDummyJsonUser, 'spaceflightnewsapi.net': () => 'network-error' });
    currentStore = await signedInStore();
    const article = makeArticle(404);
    await currentStore.dispatch(toggleFavourite(article));
    await currentStore.dispatch(saveJournalEntry({ article, note: 'Remember to watch the replay', photo: { kind: 'keep' } }));

    const navigation = await renderDetails(currentStore, { articleId: 404, preview: article });

    expect(screen.getByText('Remember to watch the replay')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Edit note & photo'));
    expect(navigation.navigate).toHaveBeenCalledWith('EditJournal', { articleId: 404 });
  });

  it('shows an error with retry when nothing is available', async () => {
    routeFetch({ 'https://dummyjson.com/users/filter': noDummyJsonUser, 'spaceflightnewsapi.net': () => 'network-error' });
    currentStore = await signedInStore();

    await renderDetails(currentStore, { articleId: 999 });

    expect(screen.getByText('Lost contact with mission control')).toBeTruthy();
    expect(screen.getByLabelText('Try again')).toBeTruthy();
  });
});
