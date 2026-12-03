import { useCallback, useEffect, useState } from 'react';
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

export default function LessonDetailScreen({ route, navigation }) {
  const { lessonId, lessonList: receivedLessonList = [] } = route.params ?? {};

  // Comprobar que la lista recibida sea válida.
  const lessonList = Array.isArray(receivedLessonList) ? receivedLessonList : [];

  // Buscar la lección actual, comparando los ID como texto.
  const currentIndex = lessonList.findIndex((item) => String(item.id) === String(lessonId));

  // Obtener la lección anterior.
  const previousLesson = currentIndex > 0 ? lessonList[currentIndex - 1] : null;

  // Obtener la lección siguiente.
  const nextLesson =
    currentIndex >= 0 && currentIndex < lessonList.length - 1 ? lessonList[currentIndex + 1] : null;

  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Cargar el contenido de la lección.
  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getLeccion(lessonId);
      setLesson(data);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el contenido de la lección.');
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  // Cargar nuevamente cuando cambie la lección.
  useEffect(() => {
    let active = true;

    const fetchLesson = async () => {
      setLoading(true);
      setError('');
      setNotice('');
      setLesson(null);

      try {
        const data = await getLeccion(lessonId);

        if (active) {
          setLesson(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'No se pudo cargar el contenido de la lección.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchLesson();

    return () => {
      active = false;
    };
  }, [lessonId]);

  // Navegar a otra lección.
  const navigateToLesson = (item) => {
    if (!item || item.id == null) return;

    navigation.replace('Leccion', {
      lessonId: item.id,
      lessonTitle: item.titulo,
      lessonList,
    });
  };

  // Marcar la lección como estudiada.
  const markStudied = async () => {
    setSaving(true);
    setNotice('');
    setError('');

    try {
      await marcarLeccionEstudiada(lessonId);

      setNotice('¡Excelente! La lección quedó registrada como estudiada.');

      await load();
    } catch (err) {
      setError(err.message || 'No se pudo registrar la lección como estudiada.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Abriendo la lección..." />;
  }

  if (error && !lesson) {
    return (
      <Screen>
        <ErrorState message={error} onRetry={load} />
      </Screen>
    );
  }

  if (!lesson) {
    return (
      <Screen>
        <EmptyState
          title="Lección no disponible"
          message="No encontramos el contenido solicitado."
        />
      </Screen>
    );
  }

  const hasQuiz = Boolean(lesson.tieneCuestionario && lesson.cuestionarioId);

  const studied = (lesson.estadoEstudiante ?? lesson.estado) === 'ESTUDIADO';

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Heading
          eyebrow="Aula de Historia"
          title={lesson.titulo}
          subtitle="Lee el contenido, comprende las ideas principales y avanza a tu ritmo."
        />

        <Panel>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>ESTADO DE LA LECCIÓN</Text>

            <Status studied={studied} />
          </View>

          <Text style={styles.sectionTitle}>Contenido</Text>

          <Text style={styles.body}>
            {lesson.definicion || 'El contenido de esta lección todavía no está disponible.'}
          </Text>

          {!!lesson.ejemplo && (
            <View style={styles.example}>
              <Text style={styles.exampleLabel}>EJEMPLO HISTÓRICO</Text>

              <Text style={styles.body}>{lesson.ejemplo}</Text>
            </View>
          )}
        </Panel>

        {error ? <ErrorState message={error} /> : null}

        {notice ? <Text style={styles.success}>{notice}</Text> : null}

        {hasQuiz ? (
          <Panel>
            <Text style={styles.sectionTitle}>Comprueba lo aprendido</Text>

            <Text style={styles.body}>
              Esta lección incluye un cuestionario. Debes responder las preguntas y aprobar con al
              menos 4 de 5 aciertos para completar la lección.
            </Text>

            <PrimaryButton
              title="Iniciar cuestionario"
              onPress={() =>
                navigation.navigate('Cuestionario', {
                  quizId: lesson.cuestionarioId,
                  lessonTitle: lesson.titulo,
                })
              }
              style={styles.action}
            />
          </Panel>
        ) : (
          <Panel>
            <Text style={styles.sectionTitle}>¿Terminaste de estudiar?</Text>

            <Text style={styles.body}>
              Cuando hayas revisado el contenido, marca esta lección como estudiada.
            </Text>

            <PrimaryButton
              title={studied ? 'Lección completada' : 'Marcar como estudiada'}
              onPress={markStudied}
              loading={saving}
              disabled={studied || saving}
              style={styles.action}
            />
          </Panel>
        )}

        {/* Navegación entre lecciones */}
        <View style={styles.navigationRow}>
          <PrimaryButton
            title="← Anterior"
            secondary
            disabled={!previousLesson}
            onPress={() => navigateToLesson(previousLesson)}
            style={styles.navigationButton}
          />

          <PrimaryButton
            title="Siguiente →"
            secondary
            disabled={!nextLesson}
            onPress={() => navigateToLesson(nextLesson)}
            style={styles.navigationButton}
          />
        </View>

        {lessonList.length <= 1 && (
          <Text style={styles.navigationHint}>
            Actualmente no hay otras lecciones disponibles para avanzar o retroceder.
          </Text>
        )}

        <PrimaryButton
          title="Volver a mis unidades"
          secondary
          onPress={() => navigation.goBack()}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 30,
  },

  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  label: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },

  sectionTitle: {
    color: palette.ink,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 15,
    marginBottom: 8,
  },

  body: {
    color: palette.primaryDark,
    fontSize: 16,
    lineHeight: 25,
  },

  example: {
    backgroundColor: palette.canvas,
    borderRadius: 13,
    padding: 14,
    marginTop: 16,
  },

  exampleLabel: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 7,
  },

  action: {
    marginTop: 16,
  },

  navigationRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 10,
  },

  navigationButton: {
    flex: 1,
    paddingHorizontal: 10,
  },

  navigationHint: {
    color: palette.muted,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },

  success: {
    color: palette.green,
    backgroundColor: palette.greenBg,
    marginHorizontal: 18,
    marginBottom: 12,
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    fontWeight: '700',
  },
});
