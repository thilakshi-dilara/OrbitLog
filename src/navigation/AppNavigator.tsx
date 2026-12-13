import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ArticleDetailsScreen } from '../features/articles/screens/ArticleDetailsScreen';
import { EditJournalScreen } from '../features/favourites/screens/EditJournalScreen';
import { colors } from '../theme/tokens';
import { MainTabs } from './MainTabs';
import type { AppStackParamList } from './types';

const Stack = createNativeStackNavigator<AppStackParamList>();

/**
 * Signed-in stack: bottom tabs, with Article Details and the journal editor pushed
 * on top so the Android back button returns to the tab the user came from.
 */
export function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Screen name="Tabs" component={MainTabs} />
      <Stack.Screen
        name="ArticleDetails"
        component={ArticleDetailsScreen}
        options={{ animation: 'slide_from_right' }}
        // One screen per article id: opening B from A pushes a new screen instead of reusing A's.
        getId={({ params }) => String(params.articleId)}
      />
      <Stack.Screen
        name="EditJournal"
        component={EditJournalScreen}
        options={{ animation: 'slide_from_bottom', presentation: 'card' }}
      />
    </Stack.Navigator>
  );
}
