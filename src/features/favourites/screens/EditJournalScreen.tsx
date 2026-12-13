import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { AppScreenProps } from '../../../navigation/types';
import { Banner } from '../../../shared/components/Banner';
import { IconButton } from '../../../shared/components/IconButton';
import { PrimaryButton } from '../../../shared/components/PrimaryButton';
import { ScreenBackground } from '../../../shared/components/ScreenBackground';
import { StateView } from '../../../shared/components/StateViews';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { colors, layout, radii, spacing, typography } from '../../../theme/tokens';
import { deleteJournalEntry, saveJournalEntry, type PhotoChange } from '../favouritesThunks';
import { selectFavourite } from '../selectors';
import { photoExists } from '../storage/photoStorage';
import { NOTE_MAX_LENGTH } from '../types';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [4, 3],
  quality: 0.7, // keeps stored photos small
};

type PermissionKind = 'camera' | 'gallery';

function explainDenied(kind: PermissionKind, canAskAgain: boolean) {
  const what = kind === 'camera' ? 'camera' : 'photo library';
  const message = canAskAgain
    ? `OrbitLog needs access to your ${what} to add a photo. You can still save a note without one.`
    : `Access to your ${what} is turned off. You can allow it in Settings, or save a note without a photo.`;
  Alert.alert(
    `${kind === 'camera' ? 'Camera' : 'Photo library'} access needed`,
    message,
    canAskAgain
      ? [{ text: 'OK' }]
      : [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => void Linking.openSettings() },
        ],
  );
}

/** Add, edit or delete the personal note and photo for a saved article. */
export function EditJournalScreen({ navigation, route }: AppScreenProps<'EditJournal'>) {
  const { articleId } = route.params;
  const dispatch = useAppDispatch();
  const favourite = useAppSelector((state) => selectFavourite(state, articleId));

  const [note, setNote] = useState(favourite?.note ?? '');
  const storedPhoto = favourite?.photoUri && photoExists(favourite.photoUri) ? favourite.photoUri : undefined;
  const [photo, setPhoto] = useState<PhotoChange>({ kind: 'keep' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saving = useRef(false);

  const previewUri =
    photo.kind === 'replace' ? photo.sourceUri : photo.kind === 'remove' ? undefined : storedPhoto;
  const isDirty = note.trim() !== (favourite?.note ?? '') || photo.kind !== 'keep';

  // Warn before leaving with unsaved changes (Android back button, gesture or header back).
  useEffect(() => {
    return navigation.addListener('beforeRemove', (event) => {
      if (!isDirty || saving.current) return;
      event.preventDefault();
      Alert.alert('Discard changes?', 'Your note and photo changes have not been saved.', [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(event.data.action) },
      ]);
    });
  }, [isDirty, navigation]);

  if (!favourite) {
    return (
      <ScreenBackground>
        <View style={styles.header}>
          <IconButton icon="arrow-left" label="Go back" onPress={() => navigation.goBack()} />
        </View>
        <StateView
          icon="bookmark"
          title="Article not saved"
          message="Save this article to your favourites before adding a note or photo."
          actionLabel="Go back"
          onAction={() => navigation.goBack()}
        />
      </ScreenBackground>
    );
  }

  const pick = async (kind: PermissionKind) => {
    setError(null);
    try {
      const permission =
        kind === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        explainDenied(kind, permission.canAskAgain);
        return;
      }
      const result =
        kind === 'camera'
          ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
          : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
      if (result.canceled || !result.assets?.[0]?.uri) return; // user cancelled: keep the current photo
      setPhoto({ kind: 'replace', sourceUri: result.assets[0].uri });
    } catch {
      setError(
        kind === 'camera'
          ? 'The camera could not be opened on this device. Try choosing a photo from the gallery.'
          : 'The photo library could not be opened. Please try again.',
      );
    }
  };

  const removePhoto = () => setPhoto(storedPhoto ? { kind: 'remove' } : { kind: 'keep' });

  const save = async () => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    const result = await dispatch(saveJournalEntry({ article: favourite.article, note, photo }));
    if (saveJournalEntry.fulfilled.match(result)) {
      navigation.goBack();
      return;
    }
    saving.current = false;
    setBusy(false);
    setError(result.payload ?? 'Could not save your note. Please try again.');
  };

  const confirmDelete = () => {
    Alert.alert('Delete note and photo?', 'The article stays in your favourites.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          saving.current = true;
          setBusy(true);
          const result = await dispatch(deleteJournalEntry(articleId));
          if (deleteJournalEntry.fulfilled.match(result)) {
            navigation.goBack();
            return;
          }
          saving.current = false;
          setBusy(false);
          setError(result.payload ?? 'Could not delete your note. Please try again.');
        },
      },
    ]);
  };

  const hasStoredEntry = !!favourite.note || !!favourite.photoUri;

  return (
    <ScreenBackground edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        <IconButton icon="x" label="Close without saving" onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle} accessibilityRole="header">
          Mission journal
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.articleTitle} numberOfLines={3}>
            {favourite.article.title}
          </Text>
          <Text style={styles.articleSource}>{favourite.article.news_site}</Text>

          {error ? <Banner tone="error">{error}</Banner> : null}

          <Text style={styles.label}>Photo</Text>
          {previewUri ? (
            <View>
              <Image source={{ uri: previewUri }} style={styles.photo} accessibilityLabel="Selected photo preview" />
              <View style={styles.photoActions}>
                <View style={styles.flex}>
                  <PrimaryButton label="Retake" icon="camera" variant="outline" onPress={() => void pick('camera')} disabled={busy} />
                </View>
                <View style={styles.gap} />
                <View style={styles.flex}>
                  <PrimaryButton label="Replace" icon="image" variant="outline" onPress={() => void pick('gallery')} disabled={busy} />
                </View>
              </View>
              <View style={styles.removePhoto}>
                <PrimaryButton label="Remove photo" icon="trash-2" variant="ghost" onPress={removePhoto} disabled={busy} />
              </View>
            </View>
          ) : (
            <View style={styles.photoPlaceholder}>
              <Feather name="camera" size={28} color={colors.purple} />
              <Text style={styles.placeholderText}>Capture a moment or choose a photo from your gallery.</Text>
              <View style={styles.photoActions}>
                <View style={styles.flex}>
                  <PrimaryButton label="Camera" icon="camera" variant="outline" onPress={() => void pick('camera')} disabled={busy} />
                </View>
                <View style={styles.gap} />
                <View style={styles.flex}>
                  <PrimaryButton label="Gallery" icon="image" variant="outline" onPress={() => void pick('gallery')} disabled={busy} />
                </View>
              </View>
            </View>
          )}

          <Text style={[styles.label, styles.noteLabel]}>Personal note</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="What made this story interesting to you?"
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.accent}
            multiline
            maxLength={NOTE_MAX_LENGTH}
            textAlignVertical="top"
            style={styles.noteInput}
            editable={!busy}
            accessibilityLabel="Personal note"
          />
          <Text style={styles.counter}>
            {note.length}/{NOTE_MAX_LENGTH}
          </Text>

          <View style={styles.saveButton}>
            <PrimaryButton label="Save journal entry" icon="check" onPress={() => void save()} loading={busy} disabled={!isDirty} />
          </View>
          {hasStoredEntry ? (
            <View style={styles.deleteButton}>
              <PrimaryButton label="Delete note & photo" icon="trash-2" variant="danger" onPress={confirmDelete} disabled={busy} />
            </View>
          ) : null}
          <Text style={styles.privacy}>
            <Feather name="lock" size={12} color={colors.textMuted} /> Notes and photos are stored privately on this device
            for your account only.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
  },
  headerTitle: { ...typography.heading, color: colors.text },
  headerSpacer: { width: layout.minTouchTarget },
  content: { padding: layout.screenPadding, paddingBottom: spacing.xxl },
  articleTitle: { ...typography.heading, color: colors.text },
  articleSource: { ...typography.overline, color: colors.accent, textTransform: 'uppercase', marginTop: spacing.xs, marginBottom: spacing.xl },
  label: { ...typography.label, color: colors.text, marginBottom: spacing.sm },
  noteLabel: { marginTop: spacing.xl },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radii.lg, backgroundColor: colors.surface },
  photoActions: { flexDirection: 'row', marginTop: spacing.md },
  gap: { width: spacing.md },
  removePhoto: { marginTop: spacing.xs },
  photoPlaceholder: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.purple,
    backgroundColor: colors.surface,
  },
  placeholderText: { ...typography.body, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
  noteInput: {
    ...typography.body,
    minHeight: 140,
    color: colors.text,
    padding: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  counter: { ...typography.caption, color: colors.textMuted, textAlign: 'right', marginTop: spacing.xs },
  saveButton: { marginTop: spacing.xl },
  deleteButton: { marginTop: spacing.md },
  privacy: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl },
});
