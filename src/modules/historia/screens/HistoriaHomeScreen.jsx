import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { clearSession, getSession } from '../services/sessionService';
import { getHistoria } from '../services/historiaService';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  Panel,
  PrimaryButton,
  Screen,
  SmallAction,
  Status,
  palette,
} from '../components/HistoriaUI';

export function HistoriaHomeScreen({ navigation }) {
  const [content, setContent] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ==================================================
  // INICIO: VERIFICACIÓN DE UNIDADES Y LECCIONES
  // ==================================================
  const inspectLessons = (data) => {
    console.log(
      '========== CONTENIDO COMPLETO DEL BACKEND ==========',
      JSON.stringify(data, null, 2),
    );

    const receivedUnits = Array.isArray(data?.unidades) ? data.unidades : [];

    const receivedLessons = receivedUnits.flatMap((unit) =>
      Array.isArray(unit.lecciones) ? unit.lecciones : [],
    );

    console.log('========== TOTAL DE UNIDADES ==========', receivedUnits.length);

    console.log('========== TOTAL DE LECCIONES ==========', receivedLessons.length);

    console.log(
      '========== LISTA DE LECCIONES RECIBIDAS ==========',
      receivedLessons.map((lesson) => ({
        id: lesson.id,
        titulo: lesson.titulo,
      })),
    );

    if (receivedLessons.length <= 1) {
      console.warn(
        'ATENCIÓN: El backend está devolviendo una sola lección o ninguna. Por eso los botones Anterior y Siguiente pueden aparecer deshabilitados.',
      );
    }
  };
  // ==================================================
  // FIN: VERIFICACIÓN DE UNIDADES Y LECCIONES
  // ==================================================

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [data, session] = await Promise.all([getHistoria(), getSession()]);

      // VERIFICACIÓN DEL CONTENIDO RECIBIDO
      inspectLessons(data);

      setContent(data);
      setUser(session?.user ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      Promise.all([getHistoria(), getSession()])
        .then(([data, session]) => {
          if (!active) return;

          // VERIFICACIÓN AL VOLVER A LA PANTALLA
          inspectLessons(data);

          setContent(data);
          setUser(session?.user ?? null);
          setError('');
        })
        .catch((err) => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }, []),
  );

  const units = useMemo(() => content?.unidades ?? [], [content]);

  const lessons = useMemo(
    () =>
      units.flatMap((unit) =>
        (unit.lecciones ?? []).map((lesson) => ({
          ...lesson,
          unidadTitulo: unit.titulo,
          unidadId: unit.id,
        })),
      ),
    [units],
  );

  const studied = lessons.filter((lesson) => lesson.estado === 'ESTUDIADO').length;

  const progress = lessons.length ? Math.round((studied / lessons.length) * 100) : 0;

  const logout = async () => {
    await clearSession();
    navigation.getParent()?.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  if (loading) {
    return <LoadingState message="Preparando tu aula de Historia..." />;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brand}>
              VIRTU <Text style={styles.brandDot}>•</Text> HISTORIA
            </Text>

            <Text style={styles.greeting}>
              Hola, {user?.nombreCompleto?.split(' ')[0] || 'estudiante'} 👋
            </Text>
          </View>

          <SmallAction title="Cerrar sesión" onPress={logout} />
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroEyebrow}>EXPLORA EL PASADO</Text>

          <Text style={styles.heroTitle}>Historia Universal</Text>

          <Text style={styles.heroText}>
            Comprende los acontecimientos que transformaron nuestro mundo, una lección a la vez.
          </Text>

          <View style={styles.heroDecoration}>
            <Text style={styles.heroEmoji}>🏛️</Text>
          </View>
        </View>

        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <View>
                  <Text style={styles.sectionLabel}>TU PROGRESO</Text>

                  <Text style={styles.progressTitle}>
                    {studied} de {lessons.length} lecciones estudiadas
                  </Text>
                </View>

                <Text style={styles.progressNumber}>{progress}%</Text>
              </View>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progress}%` }]} />
              </View>
            </View>

            <View style={styles.quickGrid}>
              <View style={styles.quickCard}>
                <Text style={styles.quickIcon}>📚</Text>
                <Text style={styles.quickNumber}>{units.length}</Text>
                <Text style={styles.quickLabel}>Unidades</Text>
              </View>

              <View style={styles.quickCard}>
                <Text style={styles.quickIcon}>📝</Text>
                <Text style={styles.quickNumber}>{lessons.length}</Text>
                <Text style={styles.quickLabel}>Lecciones</Text>
              </View>

              <View style={styles.quickCard}>
                <Text style={styles.quickIcon}>✓</Text>
                <Text style={styles.quickNumber}>{studied}</Text>
                <Text style={styles.quickLabel}>Completadas</Text>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionLabel}>TU RUTA DE APRENDIZAJE</Text>

                <Text style={styles.sectionTitle}>Unidades de estudio</Text>
              </View>
            </View>

            {units.length === 0 ? (
              <EmptyState
                title="Todavía no hay unidades"
                message="El contenido de Historia aparecerá aquí cuando esté disponible en el servidor."
              />
            ) : (
              units.map((unit, index) => (
                <Panel key={unit.id} style={styles.unitCard}>
                  <View style={styles.unitHeader}>
                    <View style={styles.unitNumber}>
                      <Text style={styles.unitNumberText}>
                        {String(index + 1).padStart(2, '0')}
                      </Text>
                    </View>

                    <View style={styles.unitTitleWrap}>
                      <Text style={styles.unitTitle}>{unit.titulo}</Text>

                      <Text style={styles.unitDescription}>
                        {unit.descripcion || 'Explora los contenidos de esta unidad.'}
                      </Text>
                    </View>
                  </View>

                  {(unit.lecciones ?? []).map((lesson) => (
                    <View key={lesson.id} style={styles.lessonRow}>
                      <View style={styles.lessonInfo}>
                        <Text style={styles.lessonTitle}>{lesson.titulo}</Text>

                        <Text style={styles.lessonMeta}>
                          {lesson.tieneCuestionario
                            ? 'Incluye cuestionario'
                            : 'Lectura y aprendizaje'}
                        </Text>

                        <Status studied={lesson.estado === 'ESTUDIADO'} />
                      </View>

                      <PrimaryButton
                        title="Abrir"
                        secondary
                        onPress={() => {
                          // LISTA COMPLETA DE LECCIONES
                          const lessonList = lessons.map(({ id, titulo }) => ({
                            id,
                            titulo,
                          }));

                          console.log('LECCIONES ENVIADAS A LA PANTALLA DE DETALLE:', lessonList);

                          navigation.navigate('Leccion', {
                            lessonId: lesson.id,
                            lessonTitle: lesson.titulo,
                            lessonList,
                          });
                        }}
                        style={styles.openButton}
                      />
                    </View>
                  ))}
                </Panel>
              ))
            )}

            <View style={{ marginHorizontal: 20 }}>
              <Text style={styles.sectionLabel}>HERRAMIENTAS DE HISTORIA</Text>
            </View>

            <View style={styles.toolsRow}>
              <PrimaryButton
                title="📖  Glosario histórico"
                secondary
                onPress={() => navigation.navigate('Glosario')}
                style={styles.toolButton}
              />

              <PrimaryButton
                title="🕰️  Línea de tiempo"
                secondary
                onPress={() => navigation.navigate('LineaTiempo')}
                style={styles.toolButton}
              />
            </View>
          </>
        )}

        <Text style={styles.footer}>VIRTU · Aprende, comprende y descubre.</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 28 },

  topBar: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  brand: {
    color: palette.primary,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  brandDot: { color: palette.accent },

  greeting: {
    color: palette.ink,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 5,
  },

  hero: {
    marginHorizontal: 18,
    marginBottom: 16,
    borderRadius: 22,
    padding: 22,
    backgroundColor: palette.ink,
    overflow: 'hidden',
    minHeight: 178,
    justifyContent: 'center',
  },

  heroEyebrow: {
    color: palette.border,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    marginTop: 8,
    maxWidth: '78%',
  },

  heroText: {
    color: palette.canvas,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    maxWidth: '78%',
  },

  heroDecoration: {
    position: 'absolute',
    right: 10,
    bottom: 14,
    opacity: 0.9,
  },

  heroEmoji: { fontSize: 76 },

  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 17,
    marginHorizontal: 18,
    marginBottom: 13,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  sectionLabel: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },

  progressTitle: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 5,
  },

  progressNumber: {
    color: palette.primary,
    fontSize: 24,
    fontWeight: '900',
  },

  progressTrack: {
    height: 9,
    borderRadius: 20,
    backgroundColor: palette.border,
    overflow: 'hidden',
    marginTop: 14,
  },

  progressFill: {
    height: '100%',
    backgroundColor: palette.primary,
    borderRadius: 20,
  },

  quickGrid: {
    flexDirection: 'row',
    gap: 9,
    marginHorizontal: 18,
    marginBottom: 22,
  },

  quickCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 15,
    padding: 12,
    alignItems: 'center',
  },

  quickIcon: { fontSize: 20 },

  quickNumber: {
    color: palette.ink,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 5,
  },

  quickLabel: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 2,
  },

  sectionHeader: {
    marginHorizontal: 20,
    marginBottom: 12,
  },

  sectionTitle: {
    color: palette.ink,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 4,
  },

  unitCard: { padding: 15 },

  unitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
  },

  unitNumber: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: palette.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  unitNumberText: {
    color: palette.primary,
    fontWeight: '900',
    fontSize: 14,
  },

  unitTitleWrap: { flex: 1 },

  unitTitle: {
    color: palette.ink,
    fontSize: 17,
    fontWeight: '800',
  },

  unitDescription: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },

  lessonRow: {
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: 13,
    paddingBottom: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  lessonInfo: { flex: 1, gap: 5 },

  lessonTitle: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: '800',
  },

  lessonMeta: {
    color: palette.muted,
    fontSize: 12,
  },

  openButton: {
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },

  toolsRow: {
    marginHorizontal: 18,
    gap: 9,
    marginTop: 10,
  },

  toolButton: { alignItems: 'flex-start' },

  footer: {
    textAlign: 'center',
    color: palette.muted,
    fontSize: 12,
    marginTop: 22,
  },
});
