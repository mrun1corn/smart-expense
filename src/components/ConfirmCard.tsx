import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Card, Modal, Portal, Text } from 'react-native-paper';

import { colors, spacing, typography } from '../theme';
import { minorToMajor } from '../utils/normalize';
import { Chips } from './Chips';

type ParsedPreview = {
  type: 'expense' | 'borrow' | 'lend';
  amount_minor: number;
  currency: 'BDT';
  category: string;
  date_iso: string;
  note?: string | null;
  confidence: number;
  alternates?: { category?: string[]; amount_minor?: number[] };
};

type ConfirmCardProps = {
  visible: boolean;
  parsed: ParsedPreview | null;
  onConfirm: (finalData: ParsedPreview) => void;
  onCancel: () => void;
  onQuickPick?: (patch: Partial<ParsedPreview>) => void;
};

const TYPE_LABELS: Record<ParsedPreview['type'], string> = {
  expense: 'খরচ',
  borrow: 'ধার নিলাম',
  lend: 'ধার দিলাম',
};

export const ConfirmCard = ({ visible, parsed, onConfirm, onCancel, onQuickPick }: ConfirmCardProps) => {
  const transformed = useMemo(() => {
    if (!parsed) {
      return null;
    }

    const alternates = parsed.alternates ?? {};
    return {
      amountMajor: minorToMajor(parsed.amount_minor).toFixed(2),
      amountChips: (alternates.amount_minor ?? []).map((value) => ({
        label: `৳${minorToMajor(value).toFixed(2)}`,
        value,
      })),
      categoryChips: (alternates.category ?? []).map((value) => ({ label: value, value })),
    };
  }, [parsed]);

  if (!visible || !parsed) {
    return null;
  }

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onCancel} contentContainerStyle={styles.modalContainer}>
        <Card accessible accessibilityLabel="Smart parse confirmation">
          <Card.Title title="সেভ করার আগে নিশ্চিত করুন" subtitle={`আত্মবিশ্বাস ${(parsed.confidence * 100).toFixed(0)}%`} />
          <Card.Content>
            <Text style={styles.line}>ধরণ: {TYPE_LABELS[parsed.type]}</Text>
            <Text style={styles.amount}>৳{minorToMajor(parsed.amount_minor).toFixed(2)}</Text>
            <Text style={styles.line}>ক্যাটাগরি: {parsed.category}</Text>
            <Text style={styles.line}>তারিখ: {parsed.date_iso}</Text>
            {parsed.note ? <Text style={styles.line}>নোট: {parsed.note}</Text> : null}

            {transformed?.amountChips.length ? (
              <Chips
                label="Amount suggestions"
                options={transformed.amountChips}
                onSelect={(value) => onQuickPick?.({ amount_minor: value })}
              />
            ) : null}

            {transformed?.categoryChips.length ? (
              <Chips
                label="Category suggestions"
                options={transformed.categoryChips}
                onSelect={(value) => onQuickPick?.({ category: value as string })}
              />
            ) : null}
          </Card.Content>
          <Card.Actions>
            <Button onPress={onCancel} accessibilityLabel="বাতিল">বাতিল</Button>
            <Button
              mode="contained"
              onPress={() => onConfirm(parsed)}
              accessibilityLabel="সেভ করুন"
            >
              সেভ
            </Button>
          </Card.Actions>
        </Card>
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
  },
  line: {
    fontSize: typography.body,
    marginBottom: spacing.xs,
    color: colors.text,
  },
  amount: {
    fontSize: typography.title,
    fontWeight: '700',
    marginBottom: spacing.sm,
    color: colors.primary,
  },
});

export default ConfirmCard;
