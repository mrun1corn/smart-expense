import { StyleSheet, View } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';

import { spacing } from '../theme';

export type TxnType = 'expense' | 'borrow' | 'lend';

type Props = {
  value: TxnType;
  onChange: (value: TxnType) => void;
};

const options = [
  { value: 'expense', label: 'খরচ' },
  { value: 'borrow', label: 'ধার নিলাম' },
  { value: 'lend', label: 'ধার দিলাম' },
] as const;

export const TxnTypeSelector = ({ value, onChange }: Props) => {
  return (
    <View style={styles.container}>
      <SegmentedButtons
        density="regular"
        value={value}
        onValueChange={(newValue) => onChange(newValue as TxnType)}
        buttons={options.map((option) => ({ ...option }))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
});

export default TxnTypeSelector;
