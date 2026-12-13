import { Feather } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import type { AuthScreenProps } from '../../../navigation/types';
import { Banner } from '../../../shared/components/Banner';
import { BrandHeader } from '../../../shared/components/BrandHeader';
import { FormScreen } from '../../../shared/components/FormScreen';
import { PrimaryButton } from '../../../shared/components/PrimaryButton';
import { TextField } from '../../../shared/components/TextField';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { colors, layout, radii, spacing, typography } from '../../../theme/tokens';
import { noticeDismissed } from '../authSlice';
import { signIn } from '../authThunks';
import { DEMO_ACCOUNT } from '../demoAccount';
import { loginSchema, type LoginFormValues } from '../validation';

export function LoginScreen({ navigation, route }: AuthScreenProps<'Login'>) {
  const dispatch = useAppDispatch();
  const sessionNotice = useAppSelector((state) => state.auth.notice);
  const registeredUsername = route.params?.registeredUsername;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const inFlight = useRef(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: registeredUsername ?? '', password: '' },
  });

  // After registration, prefill the new username and move focus to the password.
  useEffect(() => {
    if (!registeredUsername) return;
    setValue('username', registeredUsername);
    setValue('password', '');
    const timer = setTimeout(() => passwordRef.current?.focus(), 350);
    return () => clearTimeout(timer);
  }, [registeredUsername, setValue]);

  // A new registration replaces any earlier sign-in error (adjusting state during render, not in an effect).
  const [shownRegistration, setShownRegistration] = useState(registeredUsername);
  if (shownRegistration !== registeredUsername) {
    setShownRegistration(registeredUsername);
    setSubmitError(null);
  }

  const signInWith = async (values: LoginFormValues) => {
    setSubmitError(null);
    dispatch(noticeDismissed());
    const result = await dispatch(signIn(values));
    if (signIn.rejected.match(result)) {
      setSubmitError(result.payload ?? 'Could not sign in. Please try again.');
    }
    // On success the RootNavigator swaps to the signed-in flow automatically.
  };

  /** Ignores double taps and repeated keyboard submits while a sign-in is running. */
  const onSubmit = () => {
    if (inFlight.current) return;
    inFlight.current = true;
    void handleSubmit(signInWith)().finally(() => {
      inFlight.current = false;
    });
  };

  const signInWithDemo = () => {
    setValue('username', DEMO_ACCOUNT.username, { shouldValidate: true });
    setValue('password', DEMO_ACCOUNT.password, { shouldValidate: true });
    onSubmit();
  };

  return (
    <FormScreen>
      <BrandHeader subtitle="Sign in to continue your journey" />

      {registeredUsername ? (
        <Banner tone="success">
          {`Account “${registeredUsername}” created. Enter your password to sign in.`}
        </Banner>
      ) : null}
      {sessionNotice ? <Banner tone="info">{sessionNotice}</Banner> : null}
      {submitError ? <Banner tone="error">{submitError}</Banner> : null}

      <Controller
        control={control}
        name="username"
        render={({ field: { onChange, onBlur, value, ref } }) => (
          <TextField
            ref={ref}
            label="Username or email"
            icon="user"
            value={value}
            onChangeText={(text) => {
              onChange(text);
              if (submitError) setSubmitError(null);
            }}
            onBlur={onBlur}
            error={errors.username?.message}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!isSubmitting}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            ref={passwordRef}
            label="Password"
            icon="lock"
            secret
            value={value}
            onChangeText={(text) => {
              onChange(text);
              if (submitError) setSubmitError(null);
            }}
            onBlur={onBlur}
            error={errors.password?.message}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => onSubmit()}
            editable={!isSubmitting}
          />
        )}
      />

      <PrimaryButton label="Sign In" icon="log-in" onPress={() => onSubmit()} loading={isSubmitting} />

      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.line} />
      </View>

      <Pressable
        onPress={signInWithDemo}
        disabled={isSubmitting}
        style={({ pressed }) => [styles.demoCard, pressed && styles.pressed, isSubmitting && styles.disabled]}
        accessibilityRole="button"
        accessibilityLabel={`Sign in with the demo account, username ${DEMO_ACCOUNT.username}`}
        accessibilityHint="Fills in the public DummyJSON demo credentials and signs in"
      >
        <View style={styles.demoIcon}>
          <Feather name="zap" size={18} color={colors.purple} />
        </View>
        <View style={styles.demoBody}>
          <Text style={styles.demoTitle}>Try the demo account</Text>
          <Text style={styles.demoText}>
            {DEMO_ACCOUNT.username} / {DEMO_ACCOUNT.password}
          </Text>
        </View>
        <Feather name="chevron-right" size={20} color={colors.textMuted} />
      </Pressable>

      <View style={styles.footer}>
        <Text style={styles.footerText}>New to OrbitLog?</Text>
        <PrimaryButton
          label="Create Account"
          variant="ghost"
          onPress={() => navigation.navigate('Register')}
          disabled={isSubmitting}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.lg },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { ...typography.caption, color: colors.textMuted, marginHorizontal: spacing.md },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.minTouchTarget,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.purple,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.6 },
  demoIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    marginRight: spacing.md,
  },
  demoBody: { flex: 1 },
  demoTitle: { ...typography.label, color: colors.text },
  demoText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginTop: spacing.lg },
  footerText: { ...typography.body, color: colors.textMuted },
});
