import { Snackbar } from 'react-native-paper';

type AppSnackbarProps = {
  visible: boolean;
  message: string;
  onDismiss: () => void;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
};

export const AppSnackbar = ({
  visible,
  message,
  onDismiss,
  actionLabel,
  onAction,
  duration = 3500,
}: AppSnackbarProps) => (
  <Snackbar
    visible={visible}
    onDismiss={onDismiss}
    duration={duration}
    action={actionLabel ? { label: actionLabel, onPress: onAction ?? (() => undefined) } : undefined}
  >
    {message}
  </Snackbar>
);

export default AppSnackbar;
