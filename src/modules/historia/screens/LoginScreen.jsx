import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { login } from '../services/authService';
import { saveSession } from '../services/sessionService';
import { PrimaryButton, palette } from '../components/HistoriaUI';

export default function LoginScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      setError('Completa tu usuario y contraseña para continuar.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await login(username.trim(), password);
      const role = data?.usuario?.rol?.trim()?.toUpperCase();
      if (!data?.token || !data?.usuario)
        throw new Error('El servidor no devolvió los datos completos de tu sesión.');
      if (role !== 'ESTUDIANTE' && role !== 'DOCENTE')
        throw new Error('El rol recibido no está habilitado para VIRTU.');
      await saveSession(data.token, data.usuario);
      navigation.replace(role === 'ESTUDIANTE' ? 'Estudiante' : 'Docente');
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión. Verifica tus datos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.brandBlock}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>V</Text>
          </View>
          <Text style={styles.brand}>VIRTU</Text>
          <Text style={styles.brandCaption}>APRENDER CAMBIA EL MUNDO</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>MÓDULO DE HISTORIA</Text>
          <Text style={styles.title}>Bienvenido de nuevo</Text>
          <Text style={styles.subtitle}>
            Inicia sesión para continuar explorando la Historia Universal.
          </Text>

          <Text style={styles.label}>Usuario</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. alumno1"
            placeholderTextColor="#94A3B8"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            returnKeyType="next"
          />
          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            style={styles.input}
            placeholder="Ingresa tu contraseña"
            placeholderTextColor="#94A3B8"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!loading}
            onSubmitEditing={handleLogin}
            returnKeyType="go"
          />
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          <PrimaryButton
            title="Iniciar sesión"
            onPress={handleLogin}
            loading={loading}
            style={styles.submit}
          />
          <Text style={styles.help}>
            Accede con las credenciales de prueba asignadas por tu docente.
          </Text>
        </View>
        <Text style={styles.footer}>VIRTU · HISTORIA UNIVERSAL · 2026</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.canvas },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 22 },
  brandBlock: { alignItems: 'center', marginBottom: 25 },
  brandMark: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: palette.primaryDark,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  brandMarkText: { color: '#FFFFFF', fontSize: 30, fontWeight: '900' },
  brand: { color: palette.ink, fontSize: 25, fontWeight: '900', letterSpacing: 3, marginTop: 10 },
  brandCaption: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginTop: 3,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 24,
    padding: 25,
    shadowColor: '#0F172A',
    shadowOpacity: 0.07,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  eyebrow: { color: palette.primary, fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  title: { color: palette.ink, fontSize: 27, fontWeight: '900', marginTop: 8 },
  subtitle: { color: palette.muted, fontSize: 15, lineHeight: 22, marginTop: 7, marginBottom: 23 },
  label: { color: palette.ink, fontSize: 14, fontWeight: '800', marginBottom: 7 },
  input: {
    minHeight: 51,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: palette.ink,
    fontSize: 16,
    marginBottom: 17,
    backgroundColor: '#FFFFFF',
  },
  submit: { marginTop: 3 },
  errorBox: {
    backgroundColor: palette.redBg,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 11,
    padding: 11,
    marginBottom: 12,
  },
  errorText: { color: palette.red, fontSize: 14, lineHeight: 20 },
  help: { color: palette.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 16 },
  footer: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginTop: 23,
  },
});
