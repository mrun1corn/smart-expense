import { StyleSheet, View } from 'react-native';
import { Chip, Text } from 'react-native-paper';

import { spacing } from '../theme';

type ChipOption<Value extends string | number> = {
  label: string;
  value: Value;
};

type ChipsProps<Value extends string | number> = {
  label: string;
  options: ChipOption<Value>[];
  onSelect: (value: Value) => void;
};

export const Chips = <Value extends string | number>({ label, options, onSelect }: ChipsProps<Value>) => {
  if (!options.length) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {options.map((option) => (
          <Chip key={`${option.label}-${String(option.value)}`} style={styles.chip} onPress={() => onSelect(option.value)}>
            {option.label}
          </Chip>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.sm,
  },
  label: {
    marginBottom: spacing.xs,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    marginRight: spacing.xs,
    marginBottom: spacing.xs,
  },
});

export default Chips;
