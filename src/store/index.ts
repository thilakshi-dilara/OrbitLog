import { configureStore } from '@reduxjs/toolkit';

import { spaceflightApi } from '../features/articles/api/spaceflightApi';
import { authApi } from '../features/auth/api/authApi';
import { authReducer } from '../features/auth/authSlice';
import { favouritesReducer } from '../features/favourites/favouritesSlice';

export function createAppStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      favourites: favouritesReducer,
      [authApi.reducerPath]: authApi.reducer,
      [spaceflightApi.reducerPath]: spaceflightApi.reducer,
    },
    middleware: (getDefault) => getDefault().concat(authApi.middleware, spaceflightApi.middleware),
  });
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
