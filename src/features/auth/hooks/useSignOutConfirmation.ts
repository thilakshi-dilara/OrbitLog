import { useCallback } from 'react';
import { Alert } from 'react-native';

import { useAppDispatch } from '../../../store/hooks';
import { signOut } from '../authThunks';

/** Shows the sign-out confirmation used by the header icon and the Profile button. */
export function useSignOutConfirmation() {
  const dispatch = useAppDispatch();
  return useCallback(() => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void dispatch(signOut()) },
    ]);
  }, [dispatch]);
}
