import { forwardRef } from 'react';
import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { HelperText } from 'react-native-paper';

import { colors, spacing, typography } from '../theme';

type FormFieldProps = TextInputProps & {
  label: string;
  errorMessage?: string;
};

export const FormField = forwardRef<TextInput, FormFieldProps>(
  ({ label, style, errorMessage, ...inputProps }, ref) => {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.muted}
          style={[styles.input, style, errorMessage ? styles.inputError : null]}
          {...inputProps}
        />
        {errorMessage ? <HelperText type="error">{errorMessage}</HelperText> : null}
      </View>
    );
  },
);

FormField.displayName = 'FormField';

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    marginBottom: spacing.xs,
    color: colors.text,
    fontSize: typography.small,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    fontSize: typography.body,
    backgroundColor: colors.card,
    color: colors.text,
  },
  inputError: {
    borderColor: '#E74C3C',
  },
});
