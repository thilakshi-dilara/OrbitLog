import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import appConfig from '../../../../app.json';
import type { TabScreenProps } from '../../../navigation/types';
import { Avatar } from '../../../shared/components/Avatar';
import type { FeatherName } from '../../../shared/components/IconButton';
import { PrimaryButton } from '../../../shared/components/PrimaryButton';
import { ScreenBackground } from '../../../shared/components/ScreenBackground';
import { useAppSelector } from '../../../store/hooks';
import { colors, gradients, layout, radii, spacing, typography } from '../../../theme/tokens';
import { SignOutButton } from '../../auth/components/SignOutButton';
import { useSignOutConfirmation } from '../../auth/hooks/useSignOutConfirmation';
import { fullName, initials } from '../../auth/types';
import { selectFavouriteCount, selectFavourites } from '../../favourites/selectors';

const APP_VERSION = appConfig.expo.version;

export function ProfileScreen({ navigation }: TabScreenProps<'Profile'>) {
  const user = useAppSelector((state) => state.auth.user);
  const favouriteCount = useAppSelector(selectFavouriteCount);
  const journalCount = useAppSelector((state) => selectFavourites(state).filter((item) => item.note || item.photoUri).length);
  const confirmSignOut = useSignOutConfirmation();

  if (!user) return null; // RootNavigator swaps to the Login flow immediately after sign-out

  const accountType = user.provider === 'local' ? 'OrbitLog account (this device)' : 'DummyJSON demo account';

  return (
    <ScreenBackground>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Text style={styles.title} accessibilityRole="header">
            Profile
          </Text>
          <SignOutButton />
        </View>

        <LinearGradient colors={gradients.surface} style={styles.profileCard}>
          <Avatar initials={initials(user)} imageUri={user.image} size={88} label={`Profile picture of ${fullName(user)}`} />
          <Text style={styles.name}>{fullName(user) || user.username}</Text>
          <Text style={styles.username}>@{user.username}</Text>
          <View style={styles.badge}>
            <Feather name={user.provider === 'local' ? 'smartphone' : 'cloud'} size={12} color={colors.purple} />
            <Text style={styles.badgeText}>{accountType}</Text>
          </View>
        </LinearGradient>

        <View style={styles.stats}>
          <StatTile icon="bookmark" value={favouriteCount} label="Saved articles" />
          <View style={styles.statGap} />
          <StatTile icon="edit-3" value={journalCount} label="Journal entries" />
        </View>

        <Section title="Account">
          <InfoRow icon="user" label="Full name" value={fullName(user) || '—'} />
          <InfoRow icon="at-sign" label="Username" value={user.username} />
          <InfoRow icon="mail" label="Email" value={user.email || 'Not provided'} />
        </Section>

        <Section title="My space">
          <LinkRow icon="bookmark" label="My favourites" onPress={() => navigation.navigate('Favourites')} />
          <LinkRow icon="compass" label="Explore space news" onPress={() => navigation.navigate('Explore')} />
        </Section>

        <Section title="About OrbitLog">
          <Text style={styles.about}>
            OrbitLog is your personal space discovery log. Browse the latest spaceflight news from the Spaceflight News
            API, save stories you love, and keep private notes and photos alongside them.
          </Text>
          <InfoRow icon="info" label="Version" value={APP_VERSION} />
          <InfoRow icon="database" label="News source" value="Spaceflight News API v4" />
        </Section>

        <View style={styles.logout}>
          <PrimaryButton
            label="Log out"
            icon="log-out"
            variant="danger"
            onPress={confirmSignOut}
            accessibilityHint="Asks for confirmation, then signs you out"
          />
          <Text style={styles.logoutNote}>Your saved articles and notes stay on this device for your next sign-in.</Text>
        </View>
      </ScrollView>
    </ScreenBackground>
  );
}

function StatTile({ icon, value, label }: { icon: FeatherName; value: number; label: string }) {
  return (
    <View style={styles.statTile} accessible accessibilityLabel={`${value} ${label}`}>
      <Feather name={icon} size={18} color={colors.accent} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: FeatherName; label: string; value: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Feather name={icon} size={18} color={colors.textMuted} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function LinkRow({ icon, label, onPress }: { icon: FeatherName; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Feather name={icon} size={18} color={colors.accent} />
      <Text style={[styles.rowLabel, styles.linkLabel]}>{label}</Text>
      <Feather name="chevron-right" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.xxl },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.md },
  title: { ...typography.display, color: colors.text },
  profileCard: {
    alignItems: 'center',
    marginTop: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: { ...typography.title, color: colors.text, marginTop: spacing.md, textAlign: 'center' },
  username: { ...typography.body, color: colors.accent, marginTop: 2 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
  },
  badgeText: { ...typography.caption, color: colors.purple },
  stats: { flexDirection: 'row', marginTop: spacing.lg },
  statGap: { width: spacing.md },
  statTile: {
    flex: 1,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statValue: { ...typography.title, color: colors.text, marginTop: spacing.sm },
  statLabel: { ...typography.caption, color: colors.textMuted },
  section: { marginTop: spacing.xl },
  sectionTitle: { ...typography.overline, color: colors.textMuted, textTransform: 'uppercase', marginBottom: spacing.sm },
  sectionCard: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: layout.minTouchTarget + 4, gap: spacing.md },
  pressed: { opacity: 0.7 },
  rowLabel: { ...typography.body, color: colors.textMuted },
  linkLabel: { flex: 1, color: colors.text },
  rowValue: { ...typography.body, color: colors.text, flex: 1, textAlign: 'right' },
  about: { ...typography.body, color: colors.textMuted, paddingVertical: spacing.md },
  logout: { marginTop: spacing.xxl },
  logoutNote: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.md },
});
