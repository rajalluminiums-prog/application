import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Dimensions, Animated, Easing } from 'react-native';
import { theme } from '../../theme';
import DialogService, { DialogConfig } from '../../services/DialogService';

const { width } = Dimensions.get('window');

export default function AppDialog() {
  const [config, setConfig] = useState<DialogConfig | null>(null);
  const [visible, setVisible] = useState(false);

  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  const closeDialog = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.9,
        duration: 150,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
      setConfig(null);
    });
  }, [opacity, scale]);

  const showDialog = useCallback((newConfig: DialogConfig) => {
    setConfig(newConfig);
    setVisible(true);
    
    // Reset values
    opacity.setValue(0);
    scale.setValue(0.9);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        damping: 15,
        stiffness: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, scale]);

  useEffect(() => {
    DialogService.setRef({ show: showDialog });
  }, [showDialog]);

  if (!visible || !config) return null;

  const handleBackdropPress = () => {
    if (config.cancelable !== false) {
      closeDialog();
    }
  };

  const handleButtonPress = (onPress?: () => void) => {
    closeDialog();
    if (onPress) {
      // Use setTimeout to ensure the modal starts closing before the action runs,
      // which is important for navigating or opening other modals.
      setTimeout(() => {
        onPress();
      }, 50);
    }
  };

  return (
    <Modal transparent visible={visible} onRequestClose={handleBackdropPress} animationType="none">
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdrop, { opacity }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={handleBackdropPress}
          />
        </Animated.View>

        <Animated.View 
          style={[styles.dialogContainer, { opacity, transform: [{ scale }] }]} 
          pointerEvents="box-none"
        >
          <View style={styles.dialogCard}>
            <View style={styles.contentContainer}>
              <Text style={styles.title}>{config.title}</Text>
              {config.message && <Text style={styles.message}>{config.message}</Text>}
            </View>

            <View style={styles.buttonContainer}>
              {config.buttons?.map((btn, index) => {
                const isDestructive = btn.style === 'destructive';
                const isCancel = btn.style === 'cancel';
                const isLast = index === (config.buttons?.length || 0) - 1;

                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.button,
                      !isLast && styles.buttonBorder,
                    ]}
                    onPress={() => handleButtonPress(btn.onPress)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.buttonText,
                        isDestructive && styles.buttonTextDestructive,
                        isCancel && styles.buttonTextCancel,
                        (!isDestructive && !isCancel) && styles.buttonTextPrimary
                      ]}
                    >
                      {btn.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  dialogContainer: {
    width: width * 0.85,
    maxWidth: 340,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  dialogCard: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  contentContainer: {
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonBorder: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: theme.colors.border,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  buttonTextPrimary: {
    color: theme.colors.primary,
  },
  buttonTextCancel: {
    color: theme.colors.text,
    fontWeight: '500',
  },
  buttonTextDestructive: {
    color: theme.colors.error,
  },
});
