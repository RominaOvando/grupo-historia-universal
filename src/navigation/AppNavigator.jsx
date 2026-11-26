import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from '../modules/historia/screens/LoginScreen';
import { HistoriaNavigator, TeacherDashboardScreen } from '../modules/historia';
import { clearSession, getSession, saveSession } from '../modules/historia/services/sessionService';
import { getCurrentUser } from '../modules/historia/services/authService';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const session = await getSession();
      if (!session) {
        if (active) setInitialRoute('Login');
        return;
      }

      try {
        const user = await getCurrentUser(session.token);
        const role = user?.rol?.trim()?.toUpperCase();
        if (role !== 'ESTUDIANTE' && role !== 'DOCENTE') {
          throw new Error('Rol de sesión no válido.');
        }
        await saveSession(session.token, user);
        if (active) setInitialRoute(role === 'ESTUDIANTE' ? 'Estudiante' : 'Docente');
      } catch {
        await clearSession();
        if (active) setInitialRoute('Login');
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  if (!initialRoute) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Preparando VIRTU...</Text>
      </View>
    );
  }

  return (
    <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Estudiante" component={HistoriaNavigator} />
      <Stack.Screen name="Docente" component={TeacherDashboardScreen} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F7FC' },
  loadingText: { color: '#64748B', fontSize: 15, marginTop: 12 },
});
