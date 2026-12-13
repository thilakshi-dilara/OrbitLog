import { useCallback, useMemo, useState } from 'react';

import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { flattenPages, useGetArticlesInfiniteQuery } from '../api/spaceflightApi';
import type { ArticleQuery } from '../types';

/**
 * Paginated Spaceflight News feed for a query: flattened, de-duplicated articles
 * plus pull-to-refresh and infinite-scroll helpers.
 */
export function useArticleFeed(query: ArticleQuery) {
  const result = useGetArticlesInfiniteQuery(query);
  // currentData (not data): after the query changes, data would still hold the
  // previous query's articles, so a failed new search would show stale results.
  const { currentData, error, isError, isLoading, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } =
    result;
  const [isRefreshing, setRefreshing] = useState(false);

  const articles = useMemo(() => flattenPages(currentData?.pages), [currentData]);
  const totalCount = currentData?.pages[0]?.count ?? 0;

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isError, isFetching]);

  return {
    articles,
    totalCount,
    isLoading,
    /** True while the very first page is loading for this query (including after a query change). */
    isInitialLoading: isLoading || (isFetching && !isFetchingNextPage && articles.length === 0),
    isFetchingNextPage,
    hasNextPage,
    isRefreshing,
    isError,
    /** The failure was loading an extra page (infinite scroll), not the first page or a refresh. */
    isLoadMoreError: isError && isFetchNextPageError,
    errorMessage: isError ? getApiErrorMessage(error, 'Could not load space news. Please try again.') : null,
    refresh,
    loadMore,
    retry: refetch,
  };
}
