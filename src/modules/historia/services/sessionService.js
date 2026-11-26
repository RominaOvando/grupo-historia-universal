import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'virtu_token';
const USER_KEY = 'virtu_user';

export async function saveSession(token, user) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(TOKEN_KEY, token);
      window.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    return;
  }

  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export async function getSession() {
  try {
    let token;
    let rawUser;

    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return null;
      token = window.sessionStorage.getItem(TOKEN_KEY);
      rawUser = window.sessionStorage.getItem(USER_KEY);
    } else {
      token = await SecureStore.getItemAsync(TOKEN_KEY);
      rawUser = await SecureStore.getItemAsync(USER_KEY);
    }

    if (!token || !rawUser) return null;
    return { token, user: JSON.parse(rawUser) };
  } catch {
    return null;
  }
}

export async function clearSession() {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(USER_KEY);
    }
    return;
  }

  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
}
