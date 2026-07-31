import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useState } from 'react';
import { UIManager, Platform } from 'react-native';
import { AuthProvider } from './src/AuthContext';
import { QueryProvider } from './src/QueryProvider';
import AppNavigator from './src/navigation/AppNavigator';
import InitialLoader from './src/components/InitialLoader';
import AppDialog from './src/components/ui/AppDialog';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function App() {
  const [isLoaderFinished, setIsLoaderFinished] = useState(false);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <QueryProvider>
          <AppNavigator />
          {!isLoaderFinished && (
            <InitialLoader onAnimationComplete={() => setIsLoaderFinished(true)} />
          )}
          <AppDialog />
          <StatusBar style="dark" />
        </QueryProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
