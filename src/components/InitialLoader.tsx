import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, Easing, Platform, Image } from 'react-native';
import { theme } from '../theme';

const { width, height } = Dimensions.get('window');

interface InitialLoaderProps {
  onAnimationComplete: () => void;
}

export default function InitialLoader({ onAnimationComplete }: InitialLoaderProps) {
  const leftDoorAnim = useRef(new Animated.Value(0)).current;
  const rightDoorAnim = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const [isRendered, setIsRendered] = useState(true);

  useEffect(() => {
    Animated.sequence([
      // 1. Fade in and scale up logo
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.out(Easing.back(1.5))
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.out(Easing.back(1.5))
        }),
      ]),
      // 2. Pause for a moment to let the user see it
      Animated.delay(500),
      // 3. Fade out logo quickly
      Animated.timing(logoOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      // 4. Slide doors open
      Animated.parallel([
        Animated.timing(leftDoorAnim, {
          toValue: -(width / 2),
          duration: 700,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.cubic)
        }),
        Animated.timing(rightDoorAnim, {
          toValue: width / 2,
          duration: 700,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.cubic)
        }),
      ])
    ]).start(() => {
      // 5. Unmount and trigger complete
      setIsRendered(false);
      onAnimationComplete();
    });
  }, []);

  if (!isRendered) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      <Animated.View style={[styles.door, styles.doorLeft, { transform: [{ translateX: leftDoorAnim }] }]} />
      <Animated.View style={[styles.door, styles.doorRight, { transform: [{ translateX: rightDoorAnim }] }]} />
      
      <Animated.View style={[styles.logoContainer, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
        <View style={styles.logoIcon}>
          <Image source={require('../../assets/logo.png')} style={{ width: 80, height: 80, borderRadius: 20 }} resizeMode="cover" />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
    flexDirection: 'row',
  },
  door: {
    width: '50%',
    height: '100%',
    backgroundColor: theme.colors.surface,
  },
  doorLeft: {
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
  },
  doorRight: {
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.border,
  },
  logoContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10000,
  },
  logoIcon: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    color: theme.colors.primary,
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1,
  },
});
