import { useCallback, useEffect, useState } from 'react';
import { Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute, CompositeNavigationProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Button } from 'react-native-paper';
import { useForm } from 'react-hook-form';

import { colors, spacing, typography } from '../theme';
import { todayIsoLocal } from '../db/repository';
import { minorToMajor } from '../utils/normalize';
import * as repo from '../db/repository';
import { useTxStore } from '../store/useTxStore';
import type { RootStackParamList, RootTabParamList } from '../navigation/types';
import { TransactionForm, formSchema, FormValues } from '../components/TransactionForm';
import type { TxnType } from '../components/TxnTypeSelector';

type Route = RouteProp<RootStackParamList, 'Edit'>;
type Navigation = CompositeNavigationProp<
  NativeStackNavigationProp<RootStackParamList, 'Edit'>,
  BottomTabNavigationProp<RootTabParamList>
>;

const EditScreen = () => {
  const { params } = useRoute<Route>();
  const navigation = useNavigation<Navigation>();
  const updateFromManual = useTxStore((state) => state.updateFromManual);
  const deleteAndRefresh = useTxStore((state) => state.deleteAndRefresh);

  const {
    control,
    handleSubmit,
    setError,
    reset,
  } = useForm<FormValues>({
    defaultValues: {
      type: 'expense',
      amount: '',
      category: '',
      date: todayIsoLocal(),
      note: '',
    },
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const txn = await repo.getById(params.id);
        if (!txn) {
          Alert.alert('Not found', 'লেনদেনটি খুঁজে পাওয়া যায়নি।');
          navigation.goBack();
          return;
        }
        if (!active) return;
        reset({
          type: txn.type as TxnType,
          amount: minorToMajor(txn.amount_minor).toFixed(2),
          category: txn.category,
          date: txn.date_iso,
          note: txn.note ?? '',
        });
        setLoading(false);
      } catch (error) {
        console.error('Failed to load transaction', error);
        Alert.alert('Error', 'ডেটা লোড করতে সমস্যা হয়েছে।');
        navigation.goBack();
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [navigation, params.id, reset]);

  const handleSave = useCallback(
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

      setSaving(true);
      try {
        await updateFromManual({
          id: params.id,
          type: parsed.data.type,
          amount: amountNumber,
          category: parsed.data.category.trim(),
          date_iso: parsed.data.date,
          note: parsed.data.note?.trim() ?? null,
        });
        navigation.goBack();
      } finally {
        setSaving(false);
      }
    }),
    [navigation, params.id, setError, updateFromManual],
  );

  const confirmDelete = useCallback(() => {
    Alert.alert('মুছে ফেলবেন?', 'এই লেনদেনটি স্থায়ীভাবে মুছে যাবে।', [
      { text: 'বাতিল', style: 'cancel' },
      {
        text: 'মুছুন',
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          try {
            await deleteAndRefresh(params.id);
            navigation.goBack();
          } finally {
            setDeleting(false);
          }
        },
      },
    ]);
  }, [deleteAndRefresh, navigation, params.id]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        keyboardVerticalOffset={Platform.select({ ios: 64, android: 0 })}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>লেনদেন সম্পাদনা</Text>

          <TransactionForm control={control} />

          <Button mode="contained" onPress={handleSave} style={styles.saveButton} loading={saving} disabled={saving || deleting}>
            Save changes
          </Button>

          <Button
            mode="outlined"
            onPress={confirmDelete}
            style={styles.deleteButton}
            textColor="#E74C3C"
            disabled={saving || deleting}
            loading={deleting}
          >
            Delete transaction
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: {
    padding: spacing.lg,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  saveButton: {
    marginTop: spacing.lg,
  },
  deleteButton: {
    marginTop: spacing.sm,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default EditScreen;