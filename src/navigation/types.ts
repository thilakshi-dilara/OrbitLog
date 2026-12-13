import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { Article } from '../features/articles/types';

/** Screens shown while signed out. */
export type AuthStackParamList = {
  /** `registeredUsername` is set after a successful registration to show a confirmation and prefill the form. */
  Login: { registeredUsername?: string } | undefined;
  Register: undefined;
};

/** Bottom tabs shown while signed in. */
export type MainTabParamList = {
  Home: undefined;
  /** `query` lets Home hand a search over to Explore. `requestId` makes repeated identical searches apply again. */
  Explore: { query?: string; requestId?: number } | undefined;
  Favourites: undefined;
  Profile: undefined;
};

/** Signed-in stack: the tabs plus screens pushed on top of them. */
export type AppStackParamList = {
  Tabs: NavigatorScreenParams<MainTabParamList>;
  /** `preview` is the list item that was tapped, shown instantly (and offline) while fresh data loads. */
  ArticleDetails: { articleId: number; preview?: Article };
  EditJournal: { articleId: number };
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  App: NavigatorScreenParams<AppStackParamList>;
};

export type AuthScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<AuthStackParamList, T>;
export type AppScreenProps<T extends keyof AppStackParamList> = NativeStackScreenProps<AppStackParamList, T>;
export type TabScreenProps<T extends keyof MainTabParamList> = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, T>,
  NativeStackScreenProps<AppStackParamList>
>;
