import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { Controller, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { StyleSheet, Text, View, type TextInputInstance, type TextInputProps } from 'react-native';

import type { AuthScreenProps } from '../../../navigation/types';
import { Banner } from '../../../shared/components/Banner';
import { BrandHeader } from '../../../shared/components/BrandHeader';
import { FormScreen } from '../../../shared/components/FormScreen';
import { PrimaryButton } from '../../../shared/components/PrimaryButton';
import { TextField, type TextFieldProps } from '../../../shared/components/TextField';
import { useAppDispatch } from '../../../store/hooks';
import { colors, radii, spacing, typography } from '../../../theme/tokens';
import { registerAccount } from '../authThunks';
import { passwordChecks, registerSchema, type RegisterFormValues } from '../validation';

type FieldName = FieldPath<RegisterFormValues>;

const FIELDS: {
  name: FieldName;
  label: string;
  icon: TextFieldProps['icon'];
  secret?: boolean;
  input: TextInputProps;
}[] = [
  { name: 'firstName', label: 'First name', icon: 'user', input: { autoComplete: 'given-name', autoCapitalize: 'words' } },
  { name: 'lastName', label: 'Last name', icon: 'user', input: { autoComplete: 'family-name', autoCapitalize: 'words' } },
  { name: 'username', label: 'Username', icon: 'at-sign', input: { autoComplete: 'username-new', autoCapitalize: 'none', autoCorrect: false } },
  { name: 'email', label: 'Email address', icon: 'mail', input: { autoComplete: 'email', autoCapitalize: 'none', keyboardType: 'email-address', autoCorrect: false } },
  { name: 'password', label: 'Password', icon: 'lock', secret: true, input: { autoComplete: 'new-password', autoCapitalize: 'none', autoCorrect: false } },
  { name: 'confirmPassword', label: 'Confirm password', icon: 'lock', secret: true, input: { autoComplete: 'new-password', autoCapitalize: 'none', autoCorrect: false } },
];

export function RegisterScreen({ navigation }: AuthScreenProps<'Register'>) {
  const dispatch = useAppDispatch();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const inputRefs = useRef<(TextInputInstance | null)[]>([]);
  const inFlight = useRef(false);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: { firstName: '', lastName: '', username: '', email: '', password: '', confirmPassword: '' },
  });
  const password = useWatch({ control, name: 'password' });

  const createAccount = async (values: RegisterFormValues) => {
    setSubmitError(null);
    const result = await dispatch(registerAccount(values));
    if (registerAccount.fulfilled.match(result)) {
      // Only reached once the account is really stored on the device.
      navigation.popTo('Login', { registeredUsername: result.payload });
      return;
    }
    const failure = result.payload;
    if (failure?.field) setError(failure.field, { type: 'server', message: failure.message }, { shouldFocus: true });
    else setSubmitError(failure?.message ?? 'Could not create the account. Please try again.');
  };

  /** Ignores double taps and repeated keyboard submits while registration is running. */
  const onSubmit = () => {
    if (inFlight.current) return;
    inFlight.current = true;
    void handleSubmit(createAccount)().finally(() => {
      inFlight.current = false;
    });
  };

  return (
    <FormScreen>
      <BrandHeader subtitle="Create your explorer account" />
      <Banner tone="info">
        Your account is created securely on this device. Your password is stored only as a salted hash, never as plain
        text.
      </Banner>
      {submitError ? <Banner tone="error">{submitError}</Banner> : null}

      {FIELDS.map((field, index) => {
        const isLast = index === FIELDS.length - 1;
        return (
          <View key={field.name}>
            <Controller
              control={control}
              name={field.name}
              render={({ field: { onChange, onBlur, value, ref } }) => (
                <TextField
                  {...field.input}
                  ref={(node) => {
                    inputRefs.current[index] = node;
                    ref(node);
                  }}
                  label={field.label}
                  icon={field.icon}
                  secret={field.secret}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors[field.name]?.message}
                  returnKeyType={isLast ? 'go' : 'next'}
                  submitBehavior={isLast ? 'blurAndSubmit' : 'submit'}
                  onSubmitEditing={() => (isLast ? onSubmit() : inputRefs.current[index + 1]?.focus())}
                  editable={!isSubmitting}
                />
              )}
            />
            {field.name === 'password' && password.length > 0 ? <PasswordStrength password={password} /> : null}
          </View>
        );
      })}

      <PrimaryButton
        label={isSubmitting ? 'Creating account…' : 'Create Account'}
        icon="user-plus"
        onPress={() => onSubmit()}
        loading={isSubmitting}
      />

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account?</Text>
        <PrimaryButton label="Sign In" variant="ghost" onPress={() => navigation.goBack()} disabled={isSubmitting} />
      </View>
    </FormScreen>
  );
}

function PasswordStrength({ password }: { password: string }) {
  const checks = passwordChecks(password);
  const passed = checks.filter((check) => check.ok).length;
  const level = passed <= 2 ? 'Weak' : passed === 3 ? 'Good' : 'Strong';
  const color = passed <= 2 ? colors.danger : passed === 3 ? colors.favourite : colors.success;
  return (
    <View style={styles.strength} accessible accessibilityLabel={`Password strength: ${level}`}>
      <View style={styles.bars}>
        {checks.map((check, index) => (
          <View key={check.label} style={[styles.bar, { backgroundColor: index < passed ? color : colors.border }]} />
        ))}
      </View>
      <Text style={[styles.strengthLabel, { color }]}>{level}</Text>
      <View style={styles.checks}>
        {checks.map((check) => (
          <Text key={check.label} style={[styles.check, check.ok && styles.checkOk]}>
            {check.ok ? '✓' : '•'} {check.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginTop: spacing.lg },
  footerText: { ...typography.body, color: colors.textMuted },
  strength: { marginTop: -spacing.sm, marginBottom: spacing.lg },
  bars: { flexDirection: 'row', gap: spacing.xs },
  bar: { flex: 1, height: 4, borderRadius: radii.pill },
  strengthLabel: { ...typography.caption, fontWeight: '600', marginTop: spacing.xs },
  checks: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, marginTop: 2 },
  check: { ...typography.caption, color: colors.textMuted },
  checkOk: { color: colors.success },
});
