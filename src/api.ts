import axios from 'axios';
import { Platform } from 'react-native';

// For local testing on a physical device, replace with your machine's IP (e.g., http://192.168.1.5:3001)
const LOCAL_API = Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';
const PROD_API = 'https://44be-2409-40c4-2f-532-54b9-8ccb-28cc-7a9a.ngrok-free.app';

export const API_BASE_URL = 'https://44be-2409-40c4-2f-532-54b9-8ccb-28cc-7a9a.ngrok-free.app'; // Hardcoded ngrok URL for development

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
