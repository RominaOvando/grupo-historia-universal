import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

export const palette = {
  ink: '#475042',
  muted: '#707D69',
  primary: '#5B8A73',
  primaryDark: '#475042',
  primarySoft: '#E5EFE8',
  accent: '#8ED3AE',
  canvas: '#F3F8E8',
  surface: '#FFFFFF',
  border: '#D9E2C8',
  green: '#5B8A73',
  greenBg: '#E4F0E7',
  amber: '#8C6B3F',
  amberBg: '#F5EEDC',
  red: '#A34D48',
  redBg: '#F7E8E5',
};

export function Screen({ children }) {
  return <View style={styles.screen}>{children}</View>;
}

export function Heading({ eyebrow, title, subtitle }) {
  return (
    <View style={styles.heading}>
      {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text>}
      <Text style={styles.headingTitle}>{title}</Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

export function Panel({ children, style }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function PrimaryButton({ title, onPress, disabled, loading, secondary, style }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        (disabled || loading) && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? palette.primary : '#FFFFFF'} />
      ) : (
        <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function SmallAction({ title, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.smallAction}>
      <Text style={styles.smallActionText}>{title}</Text>
    </Pressable>
  );
}

export function Status({ studied }) {
  return (
    <View style={[styles.status, studied ? styles.statusDone : styles.statusPending]}>
      <Text style={[styles.statusText, studied ? styles.statusDoneText : styles.statusPendingText]}>
        {studied ? 'ESTUDIADO' : 'PENDIENTE'}
      </Text>
    </View>
  );
}

export function LoadingState({ message = 'Cargando información...' }) {
  return (
    <View style={styles.centerState}>
      <ActivityIndicator size="large" color={palette.primary} />
      <Text style={styles.stateText}>{message}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <Panel style={styles.errorPanel}>
      <Text style={styles.errorTitle}>No pudimos cargar esta información</Text>
      <Text style={styles.stateText}>{message}</Text>
      {!!onRetry && <PrimaryButton title="Intentar nuevamente" onPress={onRetry} secondary />}
    </Panel>
  );
}

export function EmptyState({ title, message }) {
  return (
    <Panel style={styles.emptyPanel}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.stateText}>{message}</Text>
    </Panel>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.canvas },
  heading: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 14 },
  eyebrow: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 7,
  },
  headingTitle: { color: palette.ink, fontSize: 27, fontWeight: '800' },
  subtitle: { color: palette.muted, fontSize: 16, lineHeight: 23, marginTop: 7 },
  panel: {
    backgroundColor: palette.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 17,
    marginHorizontal: 18,
    marginBottom: 13,
  },
  button: {
    minHeight: 48,
    backgroundColor: palette.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  buttonSecondary: {
    backgroundColor: palette.primarySoft,
    borderWidth: 1,
    borderColor: palette.border,
  },
  buttonDisabled: { opacity: 0.55 },
  buttonPressed: { opacity: 0.85 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  buttonTextSecondary: { color: palette.primaryDark },
  smallAction: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: palette.primarySoft,
  },
  smallActionText: { color: palette.primaryDark, fontSize: 14, fontWeight: '700' },
  status: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  statusDone: { backgroundColor: palette.greenBg },
  statusPending: { backgroundColor: palette.amberBg },
  statusText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  statusDoneText: { color: palette.green },
  statusPendingText: { color: palette.amber },
  centerState: {
    flex: 1,
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  stateText: { color: palette.muted, fontSize: 15, lineHeight: 22, marginTop: 8 },
  errorPanel: { borderColor: '#FECACA', backgroundColor: '#FFF7F7' },
  errorTitle: { color: palette.red, fontSize: 17, fontWeight: '800' },
  emptyPanel: { alignItems: 'flex-start' },
  emptyTitle: { color: palette.ink, fontSize: 17, fontWeight: '800' },
});
