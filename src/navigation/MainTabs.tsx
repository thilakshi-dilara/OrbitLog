import { Feather } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, View } from 'react-native';

import { ExploreScreen } from '../features/explore/screens/ExploreScreen';
import { FavouritesScreen } from '../features/favourites/screens/FavouritesScreen';
import { HomeScreen } from '../features/home/screens/HomeScreen';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import type { FeatherName } from '../shared/components/IconButton';
import { useAppSelector } from '../store/hooks';
import { colors, radii } from '../theme/tokens';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, FeatherName> = {
  Home: 'home',
  Explore: 'compass',
  Favourites: 'bookmark',
  Profile: 'user',
};

function TabIcon({ name, focused, color }: { name: keyof MainTabParamList; focused: boolean; color: string }) {
  return (
    <View style={[styles.iconPill, focused && styles.iconPillActive]}>
      <Feather name={ICONS[name]} size={20} color={color} />
    </View>
  );
}

/** Home · Explore · Favourites · Profile. Each screen draws its own header, so tab headers are hidden. */
export function MainTabs() {
  const favouriteCount = useAppSelector((state) => state.favourites.items.length);
  return (
    <Tab.Navigator
      backBehavior="history"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.label,
        tabBarHideOnKeyboard: true,
        tabBarIcon: ({ focused, color }) => <TabIcon name={route.name} focused={focused} color={color} />,
        sceneStyle: { backgroundColor: colors.background },
        animation: 'shift',
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen
        name="Favourites"
        component={FavouritesScreen}
        options={{
          tabBarBadge: favouriteCount > 0 ? favouriteCount : undefined,
          tabBarBadgeStyle: styles.badge,
          tabBarAccessibilityLabel: `Favourites, ${favouriteCount} saved`,
        }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.backgroundDeep,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
  },
  label: { fontSize: 12, fontWeight: '500' },
  iconPill: { width: 52, height: 30, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  iconPillActive: { backgroundColor: colors.surfaceRaised },
  badge: { backgroundColor: colors.primary, color: colors.onPrimary, fontSize: 10, fontWeight: '600' },
});
