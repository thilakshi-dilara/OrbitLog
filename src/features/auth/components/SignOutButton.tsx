import { IconButton } from '../../../shared/components/IconButton';
import { colors } from '../../../theme/tokens';
import { useSignOutConfirmation } from '../hooks/useSignOutConfirmation';

/** Header sign-out icon. Asks for confirmation first. */
export function SignOutButton() {
  const confirmSignOut = useSignOutConfirmation();
  return <IconButton icon="log-out" label="Sign out" onPress={confirmSignOut} color={colors.text} />;
}
