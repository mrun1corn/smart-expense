import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addMonths, format, parse } from 'date-fns';

import { colors, spacing, typography } from '../theme';
import { getMonthlyBreakdown, type MonthlySlice } from '../db/repository';
import { minorToMajor } from '../utils/normalize';

const parseMonth = (value: string) => parse(value, 'yyyy-MM', new Date());

const ReportScreen = () => {
  const [currentMonth, setCurrentMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [slices, setSlices] = useState<MonthlySlice[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const data = await getMonthlyBreakdown(currentMonth);
        if (active) {
          setSlices(data);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [currentMonth]);

  const monthLabel = useMemo(() => format(parseMonth(currentMonth), 'MMMM yyyy'), [currentMonth]);
  const totalMinor = useMemo(() => slices.reduce((sum, item) => sum + item.total_minor, 0), [slices]);
  const topSlices = useMemo(() => slices.slice(0, 3), [slices]);

  const handleMonthChange = (delta: number) => {
    const next = addMonths(parseMonth(currentMonth), delta);
    setCurrentMonth(format(next, 'yyyy-MM'));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.monthButton} onPress={() => handleMonthChange(-1)}>
            <Text style={styles.monthButtonText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.monthLabel}>{monthLabel}</Text>
          <TouchableOpacity style={styles.monthButton} onPress={() => handleMonthChange(1)}>
            <Text style={styles.monthButtonText}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>এই মাসের মোট</Text>
          <Text style={styles.summaryValue}>৳{minorToMajor(totalMinor).toFixed(2)}</Text>
          {loading ? <Text style={styles.loadingText}>Loading…</Text> : null}
        </View>

        <View style={styles.bodySection}>
          {topSlices.length === 0 ? (
            <Text style={styles.placeholder}>এই মাসে লেনদেনের ডেটা পাওয়া যায়নি।</Text>
          ) : (
            topSlices.map((slice) => {
              const percent = totalMinor === 0 ? 0 : Math.round((slice.total_minor / totalMinor) * 100);
              return (
                <View key={slice.category} style={styles.row}>
                  <Text style={styles.category}>{slice.category}</Text>
                  <Text style={styles.amount}>
                    ৳{minorToMajor(slice.total_minor).toFixed(2)} ({percent}% )
                  </Text>
                </View>
              );
            })
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: spacing.lg },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  monthButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    backgroundColor: colors.card,
  },
  monthButtonText: { fontSize: 22, color: colors.text },
  monthLabel: { fontSize: typography.subtitle, fontWeight: '700', color: colors.text },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    shadowColor: '#00000012',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  summaryTitle: { fontSize: typography.subtitle, color: colors.muted, marginBottom: spacing.xs },
  summaryValue: { fontSize: typography.title, fontWeight: '700', color: colors.text },
  loadingText: { marginTop: spacing.sm, color: colors.muted },
  bodySection: { gap: spacing.sm },
  placeholder: { color: colors.muted, fontSize: typography.body },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    padding: spacing.md,
    borderRadius: 12,
    shadowColor: '#00000008',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  category: { fontSize: typography.body, fontWeight: '600', color: colors.text },
  amount: { fontSize: typography.body, color: colors.muted },
});

export default ReportScreen;
