// ─────────────────────────────────────────────────────────────────────────────
// API Configuration — Environment-based API URL for ngrok support
// ─────────────────────────────────────────────────────────────────────────────

// To connect via ngrok:
// 1. Start ngrok:   ngrok http 3000
// 2. Copy the URL:  https://xxxx-xx-xx-xx-xx.ngrok-free.app
// 3. Set EXPO_PUBLIC_API_URL in apps/mobile/.env

import Constants from 'expo-constants';

const expoExtra = Constants.expoConfig?.extra ?? {};

export const API_URL: string =
  expoExtra.EXPO_PUBLIC_API_URL
  ?? Constants.expoConfig?.hostUri?.split(':').shift()
    ? `http://${Constants.expoConfig!.hostUri!.split(':').shift()}:3001`
    : 'http://localhost:3001';

export default {
  API_URL,
  API_TIMEOUT: 15000,
};
