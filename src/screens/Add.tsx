import { useCallback, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Button } from 'react-native-paper';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import AppSnackbar from '../components/AppSnackbar';
import ConfirmCard from '../components/ConfirmCard';
import { FormField } from '../components/FormField';
import { colors, spacing, typography } from '../theme';
import type { RootTabParamList } from '../navigation/types';
import fallbackParser, { type Parsed } from '../utils/fallbackParser';
import { minorToMajor } from '../utils/normalize';
import { AUTO_SAVE_THRESHOLD, CONFIRM_THRESHOLD } from '../utils/thresholds';
import { useTxStore } from '../store/useTxStore';
import { todayIsoLocal } from '../db/repository';
import TxnTypeSelector, { type TxnType } from '../components/TxnTypeSelector';
import { TransactionForm, formSchema as baseSchema } from '../components/TransactionForm';

const formSchema = baseSchema.extend({
  smartText: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type NavigationProp = BottomTabNavigationProp<RootTabParamList, 'Add'>;

type SnackbarState = {
  visible: boolean;
  message: string;
  undo: boolean;
};

const defaultSnackbar: SnackbarState = { visible: false, message: '', undo: false };

const AddScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const addFromManual = useTxStore((state) => state.addFromManual);
  const addFromParsed = useTxStore((state) => state.addFromParsed);
  const undoLast = useTxStore((state) => state.undoLast);

  const scrollRef = useRef<ScrollView>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [confirmParsed, setConfirmParsed] = useState<Parsed | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState>(defaultSnackbar);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    watch,
  } = useForm<FormValues>({
    defaultValues: {
      type: 'expense',
      amount: '',
      category: '',
      date: todayIsoLocal(),
      note: '',
      smartText: '',
    },
  });

  const smartTextValue = watch('smartText');

  const showSnackbar = useCallback((message: string, undo = false) => {
    setSnackbar({ visible: true, message, undo });
  }, []);

  const applyParsedToForm = useCallback(
    (parsed: Parsed) => {
      if (parsed.type) {
        setValue('type', parsed.type as TxnType, { shouldDirty: true });
      }
      if (parsed.amount_minor > 0) {
        setValue('amount', minorToMajor(parsed.amount_minor).toFixed(2), {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      if (parsed.category) {
        setValue('category', parsed.category, { shouldDirty: true, shouldValidate: true });
      }
      if (parsed.date_iso) {
        setValue('date', parsed.date_iso, { shouldDirty: true, shouldValidate: true });
      }
      if (parsed.note) {
        setValue('note', parsed.note, { shouldDirty: true });
      }
    },
    [setValue],
  );

  const handleAutoSave = useCallback(
    async (parsed: Parsed) => {
      await addFromParsed({
        type: parsed.type,
        amount_minor: parsed.amount_minor,
        category: parsed.category,
        date_iso: parsed.date_iso,
        note: parsed.note ?? null,
        nlp_confidence: parsed.confidence,
        nlp_source: 'rules',
      });
      showSnackbar('Saved • Undo', true);
      reset({ type: 'expense', amount: '', category: '', date: todayIsoLocal(), note: '', smartText: '' });
      navigation.navigate('Home');
    },
    [addFromParsed, navigation, reset, showSnackbar],
  );

  const handleParsedResult = useCallback(
    async (result: Parsed) => {
      const enriched: Parsed = {
        ...result,
        note: result.note ?? undefined,
      };

      applyParsedToForm(enriched);

      if (enriched.amount_minor > 0 && enriched.confidence >= AUTO_SAVE_THRESHOLD) {
        await handleAutoSave(enriched);
        return;
      }

      if (enriched.amount_minor > 0 && enriched.confidence >= CONFIRM_THRESHOLD) {
        setConfirmParsed(enriched);
        setConfirmVisible(true);
        showSnackbar('Review and save', false);
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
        return;
      }

      setConfirmParsed(enriched);
      setConfirmVisible(true);
      showSnackbar('Partial parse applied. Fill remaining fields.', false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
    },
    [applyParsedToForm, handleAutoSave, showSnackbar],
  );

  const handleParse = useCallback(async () => {
    if (!smartTextValue || !smartTextValue.trim()) {
      Alert.alert('Smart text empty', 'Paste a command to parse.');
      return;
    }

    const result = fallbackParser.parse(smartTextValue);
    await handleParsedResult(result);
  }, [handleParsedResult, smartTextValue]);

  const handleManualSave = useCallback(
    handleSubmit(async (values) => {
      const parsed = formSchema.safeParse(values);
      if (!parsed.success) {
        parsed.error.errors.forEach((issue) => {
          const field = issue.path[0];
          if (typeof field === 'string') {
            setError(field as keyof FormValues, { message: issue.message });
          }
        });
        return;
      }

      const amountNumber = Number(parsed.data.amount);
      if (Number.isNaN(amountNumber)) {
        Alert.alert('Invalid amount', 'Amount must be numeric.');
        return;
      }

      await addFromManual({
        type: parsed.data.type,
        amount: amountNumber,
        category: parsed.data.category.trim(),
        date_iso: parsed.data.date,
        note: parsed.data.note?.trim() ?? null,
      });

      showSnackbar('Saved • Undo', true);
      reset({ type: 'expense', amount: '', category: '', date: todayIsoLocal(), note: '', smartText: '' });
      navigation.navigate('Home');
    }),
    [addFromManual, navigation, reset, setError, showSnackbar],
  );

  const handleConfirmSave = useCallback(
    async (finalData: Parsed) => {
      setConfirmVisible(false);
      await handleAutoSave(finalData);
    },
    [handleAutoSave],
  );

  const handleQuickPick = useCallback(
    (patch: Partial<Parsed>) => {
      setConfirmParsed((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...patch } as Parsed;
        applyParsedToForm(next);
        return next;
      });
    },
    [applyParsedToForm],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        keyboardVerticalOffset={Platform.select({ ios: 64, android: 0 })}
      >
        <ScrollView ref={scrollRef} contentContainerStyle={styles.container}>
          <Text style={styles.title}>Add Expense</Text>

          <Text style={styles.sectionTitle}>Smart text (optional)</Text>
          {location && (
            <Text style={styles.locationText}>
              Lat: {location.coords.latitude.toFixed(4)}, Lon: {location.coords.longitude.toFixed(4)}
            </Text>
          )}
          <Controller
            control={control}
            name="smartText"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="Paste command"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                placeholder="e.g. বাজার ৫৫০"
                multiline
                numberOfLines={2}
                textAlignVertical="top"
              />
            )}
          />
          <Button mode="outlined" onPress={handleParse} style={styles.parseButton} icon="auto-fix">
            Parse
          </Button>

          <Text style={styles.sectionTitle}>Manual entry</Text>
          <TransactionForm control={control} />

          <Button mode="contained" onPress={handleManualSave} style={styles.saveButton}>
            Save Expense
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmCard
        visible={confirmVisible}
        parsed={confirmParsed}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmVisible(false)}
        onQuickPick={handleQuickPick}
      />

      <AppSnackbar
        visible={snackbar.visible}
        message={snackbar.message}
        onDismiss={() => setSnackbar(defaultSnackbar)}
        actionLabel={snackbar.undo ? 'Undo' : undefined}
        onAction={snackbar.undo ? async () => { setSnackbar(defaultSnackbar); await undoLast(); } : undefined}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.subtitle,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  parseButton: {
    alignSelf: 'flex-start',
    marginBottom: spacing.lg,
  },
  saveButton: {
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
  },
  locationText: {
    fontSize: typography.small,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
});

export default AddScreen;
