export interface DialogButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface DialogConfig {
  title: string;
  message?: string;
  buttons?: DialogButton[];
  cancelable?: boolean;
}

class DialogService {
  private static dialogRef: {
    show: (config: DialogConfig) => void;
  } | null = null;

  static setRef(ref: any) {
    this.dialogRef = ref;
  }

  static alert(
    title: string,
    message?: string,
    buttons?: DialogButton[],
    options?: { cancelable?: boolean }
  ) {
    if (this.dialogRef) {
      this.dialogRef.show({
        title,
        message,
        buttons: buttons || [{ text: 'OK' }],
        cancelable: options?.cancelable ?? true,
      });
    } else {
      // Fallback to native alert if ref is not set yet (should not happen normally)
      console.warn('DialogService ref not set, falling back to native Alert');
      import('react-native').then(({ Alert }) => {
        Alert.alert(title, message || '', buttons, options);
      });
    }
  }
}

export default DialogService;
