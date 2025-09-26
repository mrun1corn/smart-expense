import { Control, Controller } from 'react-hook-form';
import { z } from 'zod';

import { FormField } from './FormField';
import TxnTypeSelector, { type TxnType } from './TxnTypeSelector';

export const formSchema = z.object({
  type: z.enum(['expense', 'borrow', 'lend']),
  amount: z.string().min(1, 'Amount is required'),
  category: z.string().min(1, 'Category is required'),
  date: z
    .string()
    .min(1, 'Date is required')
    .regex(/\d{4}-\d{2}-\d{2}/, 'Use YYYY-MM-DD format'),
  note: z.string().optional(),
});

export type FormValues = z.infer<typeof formSchema>;

type Props = {
  control: Control<any>;
};

export const TransactionForm = ({ control }: Props) => {
  return (
    <>
      <Controller
        control={control}
        name="type"
        render={({ field: { value, onChange } }) => (
          <TxnTypeSelector value={value as TxnType} onChange={onChange} />
        )}
      />

      <Controller
        control={control}
        name="amount"
        rules={{ required: 'Amount is required' }}
        render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <FormField
            label="Amount"
            keyboardType="decimal-pad"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="0.00"
            errorMessage={error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="category"
        rules={{ required: 'Category is required' }}
        render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <FormField
            label="Category"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Groceries"
            autoCapitalize="words"
            errorMessage={error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="date"
        rules={{ required: 'Date is required' }}
        render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <FormField
            label="Date"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="YYYY-MM-DD"
            autoCapitalize="none"
            errorMessage={error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field: { onChange, onBlur, value } }) => (
          <FormField
            label="Note"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Optional details"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        )}
      />
    </>
  );
};


