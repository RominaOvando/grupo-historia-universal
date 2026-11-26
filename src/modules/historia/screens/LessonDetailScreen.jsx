import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { getLeccion, marcarLeccionEstudiada } from '../services/historiaService';

import {
  EmptyState,
  ErrorState,
  Heading,
  LoadingState,
  Panel,
  PrimaryButton,
  Screen,
  Status,
  palette,
} from '../components/HistoriaUI';

// Convierte los datos del Backend a texto seguro para React.
function texto(valor, alternativa = '') {
  if (typeof valor === 'string' || typeof valor === 'number') {
    return String(valor);
  }

  return alternativa;
}

export default function LessonDetailScreen({ route, navigation }) {
  const lessonId = route.params?.lessonId;

  const lessonList = Array.isArray(route.params?.lessonList) ? route.params.lessonList : [];

  const currentIndex = lessonList.findIndex((item) => String(item.id) === String(lessonId));

  const previousLesson = currentIndex > 0 ? lessonList[currentIndex - 1] : null;

  const nextLesson =
    currentIndex >= 0 && currentIndex < lessonList.length - 1 ? lessonList[currentIndex + 1] : null;

  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Consulta la lección en el Backend.
  const load = useCallback(async () => {
    if (!lessonId) {
      setError('No se recibió el identificador de la lección.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await getLeccion(lessonId);
      setLesson(result);
    } catch (err) {
      setError(err.message || 'No se pudo cargar la lección.');
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  // Actualiza los datos al entrar o regresar del cuestionario.
  useFocusEffect(
    useCallback(() => {
      let activo = true;

      const recargar = async () => {
        if (!lessonId) {
          if (activo) {
            setError('No se recibió el identificador de la lección.');
            setLoading(false);
          }
          return;
        }

        setLoading(true);
        setError('');

        try {
          const result = await getLeccion(lessonId);

          if (activo) {
            setLesson(result);
          }
        } catch (err) {
          if (activo) {
            setError(err.message || 'No se pudo cargar la lección.');
          }
        } finally {
          if (activo) {
            setLoading(false);
          }
        }
      };

      recargar();

      return () => {
        activo = false;
      };
    }, [lessonId]),
  );

  // Navega entre lecciones.
  const navegar = (item) => {
    if (!item?.id) return;

    setNotice('');

    navigation.replace('Leccion', {
      lessonId: item.id,
      lessonTitle: texto(item.titulo, 'Lección'),
      lessonList,
    });
  };

  // Solo permite marcar manualmente lecciones sin cuestionario.
  const marcar = async () => {
    if (saving || !lesson || lesson.tieneCuestionario) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await marcarLeccionEstudiada(lessonId);
      await load();

      setNotice('¡Muy bien! Tu avance se guardó en VIRTU.');
    } catch (err) {
      setError(err.message || 'No se pudo guardar el avance.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !lesson) {
    return <LoadingState message="Cargando la lección de Historia..." />;
  }

  if (!lesson) {
    return (
      <Screen>
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <EmptyState title="Lección no disponible" message="No hay información para mostrar." />
        )}

        <PrimaryButton
          title="Volver a las unidades"
          secondary
          onPress={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  const studied = (lesson.estadoEstudiante ?? lesson.estado) === 'ESTUDIADO';

  const hasQuiz = Boolean(lesson.tieneCuestionario);
  const quizId = lesson.cuestionarioId;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Heading
          eyebrow="VIRTU · HISTORIA UNIVERSAL"
          title={texto(lesson.titulo, 'Lección de Historia')}
          subtitle="Explora el acontecimiento, comprende su contexto y registra tu aprendizaje."
        />

        <Panel>
          <View style={styles.stateRow}>
            <Text style={styles.overline}>ESTADO ACTUAL</Text>

            <Status studied={studied} />
          </View>

          {currentIndex >= 0 && (
            <Text style={styles.position}>
              Lección {currentIndex + 1} de {lessonList.length}
            </Text>
          )}

          <Text style={styles.sectionTitle}>📖 ¿Qué debes conocer?</Text>

          <Text style={styles.body}>
            {texto(lesson.definicion, 'El contenido de esta lección aún no está disponible.')}
          </Text>

          {Boolean(lesson.ejemplo) && (
            <View style={styles.example}>
              <Text style={styles.exampleLabel}>🏛️ EJEMPLO HISTÓRICO</Text>

              <Text style={styles.body}>{texto(lesson.ejemplo)}</Text>
            </View>
          )}
        </Panel>

        {error ? <ErrorState message={error} onRetry={load} /> : null}

        {notice ? <Text style={styles.success}>{notice}</Text> : null}

        {hasQuiz ? (
          <Panel>
            <Text style={styles.sectionTitle}>📝 Comprueba lo aprendido</Text>

            <Text style={styles.body}>
              Responde el cuestionario de esta lección. Según el contrato VIRTU, se aprueba con al
              menos 4 respuestas correctas de 5. La nota y el progreso los calcula el servidor.
            </Text>

            {studied && (
              <Text style={styles.completed}>
                Ya aprobaste esta lección. Puedes volver a realizar el cuestionario si lo deseas.
              </Text>
            )}

            {quizId ? (
              <PrimaryButton
                title={studied ? 'Volver a practicar' : 'Iniciar cuestionario'}
                onPress={() =>
                  navigation.navigate('Cuestionario', {
                    quizId,
                    lessonTitle: texto(lesson.titulo, 'Lección'),
                  })
                }
                style={styles.action}
              />
            ) : (
              <Text style={styles.warning}>
                El servidor indica que hay evaluación, pero no devolvió su identificador.
              </Text>
            )}
          </Panel>
        ) : (
          <Panel>
            <Text style={styles.sectionTitle}>✅ Registrar mi aprendizaje</Text>

            <Text style={styles.body}>
              Esta lección no tiene cuestionario. Cuando termines de leerla, puedes marcarla como
              estudiada.
            </Text>

            <PrimaryButton
              title={studied ? 'Lección completada' : 'Marcar como estudiada'}
              onPress={marcar}
              disabled={studied || saving}
              loading={saving}
              style={styles.action}
            />
          </Panel>
        )}

        <Text style={styles.overline}>CONTINÚA TU RECORRIDO</Text>

        <View style={styles.navigationRow}>
          <PrimaryButton
            title="← Anterior"
            secondary
            disabled={!previousLesson}
            onPress={() => navegar(previousLesson)}
            style={styles.navigationButton}
          />

          <PrimaryButton
            title="Siguiente →"
            secondary
            disabled={!nextLesson}
            onPress={() => navegar(nextLesson)}
            style={styles.navigationButton}
          />
        </View>

        <PrimaryButton
          title="Volver a mis unidades"
          secondary
          onPress={() => navigation.navigate('InicioHistoria')}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 32,
  },

  stateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  overline: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    marginHorizontal: 18,
    marginBottom: 10,
  },

  position: {
    color: palette.muted,
    fontSize: 13,
    marginTop: 10,
  },

  sectionTitle: {
    color: palette.ink,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 15,
    marginBottom: 10,
  },

  body: {
    color: palette.primaryDark,
    fontSize: 16,
    lineHeight: 26,
  },

  example: {
    backgroundColor: palette.canvas,
    borderRadius: 14,
    padding: 15,
    marginTop: 18,
  },

  exampleLabel: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 8,
  },

  action: {
    marginTop: 16,
  },

  completed: {
    color: palette.green,
    fontSize: 14,
    marginTop: 12,
    fontWeight: '700',
  },

  warning: {
    color: palette.red,
    fontSize: 14,
    marginTop: 12,
  },

  success: {
    color: palette.green,
    backgroundColor: palette.greenBg,
    marginHorizontal: 18,
    marginBottom: 13,
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    fontWeight: '700',
  },

  navigationRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 18,
    marginBottom: 12,
  },

  navigationButton: {
    flex: 1,
    paddingHorizontal: 8,
  },
});
