import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Swipeable } from 'react-native-gesture-handler';
import { MaterialIcons } from '@expo/vector-icons';

import { useTxStore } from '../store/useTxStore';
import { colors, spacing, typography } from '../theme';
import AppSnackbar from '../components/AppSnackbar';
import type { RootStackParamList, RootTabParamList } from '../navigation/types';

const todayLabel = (totalMinor: number) => `আজকের মোট: ৳${(totalMinor / 100).toFixed(2)}`;

const typeSymbol: Record<'expense' | 'borrow' | 'lend', string> = {
  expense: '💸',
  borrow: '⬅️',
  lend: '➡️',
};

type Navigation = CompositeNavigationProp<
  BottomTabNavigationProp<RootTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function Home() {
  const navigation = useNavigation<Navigation>();
  const { recent, todayTotalMinor, loadDashboard, lastDeletedTxn, restoreLastDeleted, clearLastDeleted, deleteAndRefresh } = useTxStore();
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const openSwipeableRef = useRef<Swipeable | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard]),
  );

  useEffect(() => {
    if (lastDeletedTxn) {
      setSnackbarVisible(true);
    }
  }, [lastDeletedTxn]);

  const handleEdit = useCallback(
    (id: string) => {
      openSwipeableRef.current?.close();
      navigation.navigate('Edit', { id });
    },
    [navigation],
  );

  const handleDelete = useCallback(
    (id: string) => {
      openSwipeableRef.current?.close();
      Alert.alert(
        'Delete Transaction',
        'Are you sure you want to delete this transaction?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deleteAndRefresh(id),
          },
        ],
      );
    },
    [deleteAndRefresh],
  );

  const renderRightActions = (id: string) => {
    return (
      <View style={styles.rightActionContainer}>
        <TouchableOpacity
          style={[styles.rightActionButton, { backgroundColor: colors.primary }]}
          onPress={() => handleEdit(id)}
        >
          <MaterialIcons name="edit" size={24} color="white" />
          <Text style={styles.actionText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.rightActionButton, { backgroundColor: '#E74C3C' }]}
          onPress={() => handleDelete(id)}
        >
          <MaterialIcons name="delete" size={24} color="white" />
          <Text style={styles.actionText}>Delete</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>আজকের হিসাব</Text>
          <Text style={styles.summaryValue}>{todayLabel(todayTotalMinor)}</Text>
        </View>

        <Text style={styles.sectionTitle}>সাম্প্রতিক লেনদেন</Text>
        {recent.length === 0 ? (
          <Text style={styles.emptyState}>এখনো কোনো লেনদেন যোগ করা হয়নি।</Text>
        ) : (
          recent.map((item) => (
            <Swipeable
              key={item.id}
              renderRightActions={() => renderRightActions(item.id)}
              onSwipeableOpen={(_, swipeable) => {
                if (openSwipeableRef.current && openSwipeableRef.current !== swipeable) {
                  openSwipeableRef.current.close();
                }
                openSwipeableRef.current = swipeable;
              }}
              onSwipeableClose={() => {
                if (openSwipeableRef.current) {
                  openSwipeableRef.current = null;
                }
              }}
            >
              <View style={styles.itemRow}>
                <View>
                  <Text style={styles.itemCategory}>
                    {typeSymbol[item.type as 'expense' | 'borrow' | 'lend']} {item.category}
                  </Text>
                  <Text style={styles.itemMeta}>{item.date_iso}</Text>
                </View>
                <View style={styles.itemActions}>
                  <Text style={styles.itemAmount}>৳{(item.amount_minor / 100).toFixed(2)}</Text>
                </View>
              </View>
            </Swipeable>
          ))
        )}
      </ScrollView>

      <AppSnackbar
        visible={snackbarVisible}
        message="Deleted • Undo"
        onDismiss={() => {
          setSnackbarVisible(false);
          clearLastDeleted();
        }}
        actionLabel="Undo"
        onAction={async () => {
          await restoreLastDeleted();
          setSnackbarVisible(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  summaryCard: {
    backgroundColor: colors.primary,
    padding: spacing.lg,
    borderRadius: 16,
  },
  summaryLabel: {
    color: '#ffffff99',
    fontSize: typography.small,
    marginBottom: spacing.xs,
  },
  summaryValue: {
    color: '#fff',
    fontSize: typography.title,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: typography.subtitle,
    fontWeight: '600',
    color: colors.text,
  },
  emptyState: {
    color: colors.muted,
    fontSize: typography.body,
  },
  itemRow: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#00000010',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  itemCategory: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  itemMeta: {
    fontSize: typography.small,
    color: colors.muted,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  itemAmount: {
    fontSize: typography.subtitle,
    fontWeight: '600',
    color: colors.primary,
  },
  rightActionContainer: {
    width: 180,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  rightActionButton: {
    width: 80,
    height: 80,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});