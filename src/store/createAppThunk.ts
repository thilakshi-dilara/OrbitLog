import { createAsyncThunk } from '@reduxjs/toolkit';

import type { AppDispatch, RootState } from './index';

/** `createAsyncThunk` pre-typed with the app's state and dispatch. */
export const createAppThunk = createAsyncThunk.withTypes<{ dispatch: AppDispatch; state: RootState }>();
