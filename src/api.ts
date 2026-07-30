import axios from 'axios';
import { Platform } from 'react-native';

// For local testing on a physical device, replace with your machine's IP (e.g., http://192.168.1.5:3001)
const LOCAL_API = Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';
const PROD_API = 'https://api-ur79.onrender.com';

export const API_BASE_URL = 'https://api-ur79.onrender.com'; // Using PROD_API by default to ensure it works immediately

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
