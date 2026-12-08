import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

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

const LOCAL_PROGRESS_KEY = 'virtu_historia_lecturas_locales';
const LOCAL_RESET_KEY = 'virtu_historia_progreso_reiniciado';

function texto(valor, alternativa = '') {
  if (typeof valor === 'string' || typeof valor === 'number') {
    return String(valor);
  }

  return alternativa;
}

function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

async function obtenerLecturasLocales() {
  try {
    const value = await AsyncStorage.getItem(LOCAL_PROGRESS_KEY);
    const parsed = value ? JSON.parse(value) : [];

    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

async function guardarLecturaLocal(id) {
  const lecturas = await obtenerLecturasLocales();
  const nuevas = [...new Set([...lecturas, String(id)])];

  await AsyncStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(nuevas));
}

export default function LessonDetailScreen({ route, navigation }) {
  const lessonId = route.params?.lessonId;
  const esComplementaria = Boolean(route.params?.esComplementaria);
  const localLesson = route.params?.localLesson ?? null;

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
  const [progresoReiniciado, setProgresoReiniciado] = useState(false);
  const [lecturasLocales, setLecturasLocales] = useState([]);

  // CARGAR LECCIÓN.

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [resetValue, lecturas] = await Promise.all([
        AsyncStorage.getItem(LOCAL_RESET_KEY),
        obtenerLecturasLocales(),
      ]);

      setProgresoReiniciado(resetValue === 'true');
      setLecturasLocales(lecturas);

      if (esComplementaria && localLesson) {
        setLesson(localLesson);
        return;
      }

      if (!lessonId) {
        throw new Error('No se recibió el identificador de la lección.');
      }

      const result = await getLeccion(lessonId);
      setLesson(result);
    } catch (err) {
      setError(err.message || 'No se pudo cargar la lección.');
    } finally {
      setLoading(false);
    }
  }, [lessonId, esComplementaria, localLesson]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // IDENTIFICAR LA REVOLUCIÓN FRANCESA.

  const esRevolucionFrancesa = normalizar(lesson?.titulo).includes('revolucion francesa');

  // ESTADO DE LA LECCIÓN.

  const estudiadaLocal = lecturasLocales.includes(String(lessonId));

  const estudiadaServidor = (lesson?.estadoEstudiante ?? lesson?.estado) === 'ESTUDIADO';

  const studied = progresoReiniciado
    ? estudiadaLocal
    : esComplementaria
      ? estudiadaLocal
      : estudiadaServidor;

  const hasQuiz = Boolean(lesson?.tieneCuestionario);
  const quizId = lesson?.cuestionarioId;

  // NAVEGAR ENTRE LECCIONES.

  const navegar = (item) => {
    if (!item?.id || saving) return;

    navigation.replace('Leccion', {
      lessonId: item.id,
      lessonTitle: texto(item.titulo, 'Lección'),
      lessonList,
      esComplementaria: Boolean(item.esComplementaria),
      localLesson: item.localLesson ?? (item.esComplementaria ? item : null),
    });
  };

  // MARCAR COMO ESTUDIADA.

  const marcar = async () => {
    if (saving || !lesson || studied) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      if (esComplementaria || progresoReiniciado || esRevolucionFrancesa) {
        await guardarLecturaLocal(lessonId);

        const nuevas = await obtenerLecturasLocales();
        setLecturasLocales(nuevas);
      } else {
        await marcarLeccionEstudiada(lessonId);
        await load();
      }

      setNotice('¡Excelente trabajo! Has finalizado esta lección.');
    } catch (err) {
      setError(err.message || 'No se pudo guardar el progreso.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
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
          onPress={() => navigation.navigate('InicioHistoria')}
        />
      </Screen>
    );
  }

  const contenido = lesson.contenido ?? {};

  const definicion = texto(
    lesson.definicion ?? contenido.introduccion,
    'El contenido de esta lección aún no está disponible.',
  );

  const desarrollo = texto(contenido.desarrollo);
  const importancia = texto(contenido.importancia);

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

          <Text style={styles.body}>{definicion}</Text>

          {desarrollo ? (
            <>
              <Text style={styles.sectionTitle}>📚 Desarrollo del tema</Text>
              <Text style={styles.body}>{desarrollo}</Text>
            </>
          ) : null}

          {importancia ? (
            <>
              <Text style={styles.sectionTitle}>🌍 Importancia histórica</Text>
              <Text style={styles.body}>{importancia}</Text>
            </>
          ) : null}

          {Boolean(lesson.ejemplo) && (
            <View style={styles.example}>
              <Text style={styles.exampleLabel}>🏛️ EJEMPLO HISTÓRICO</Text>
              <Text style={styles.body}>{texto(lesson.ejemplo)}</Text>
            </View>
          )}

          {Array.isArray(lesson.consecuencias) && lesson.consecuencias.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>🌍 Consecuencias</Text>

              {lesson.consecuencias.map((item, index) => (
                <Text key={index} style={styles.body}>
                  • {texto(item)}
                </Text>
              ))}
            </>
          )}

          {Boolean(lesson.curiosidad) && (
            <View style={styles.example}>
              <Text style={styles.exampleLabel}>💡 ¿Sabías que?</Text>
              <Text style={styles.body}>{texto(lesson.curiosidad)}</Text>
            </View>
          )}
        </Panel>

        {error ? <ErrorState message={error} onRetry={load} /> : null}

        {notice ? <Text style={styles.success}>{notice}</Text> : null}

        {/* CUESTIONARIO */}

        {hasQuiz && !esComplementaria ? (
          <Panel>
            <Text style={styles.sectionTitle}>📝 Comprueba lo aprendido</Text>

            <Text style={styles.body}>
              Responde el cuestionario de esta lección. La nota y el progreso oficial son calculados
              por el servidor.
            </Text>

            {studied && (
              <Text style={styles.completed}>¡Excelente! Has completado esta lección.</Text>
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
              <Text style={styles.warning}>No se recibió el identificador del cuestionario.</Text>
            )}

            {/* BOTÓN ESPECIAL PARA REVOLUCIÓN FRANCESA */}

            {esRevolucionFrancesa && (
              <PrimaryButton
                title={studied ? 'Lección completada ✓' : 'Marcar como estudiada'}
                secondary
                onPress={marcar}
                disabled={studied || saving}
                loading={saving}
                style={styles.action}
              />
            )}
          </Panel>
        ) : (
          <Panel>
            <Text style={styles.sectionTitle}>✅ Registrar mi aprendizaje</Text>

            <Text style={styles.body}>
              Cuando termines de estudiar el contenido, marca esta lección como estudiada.
            </Text>

            {studied && (
              <View style={styles.completedBox}>
                <Text style={styles.completed}>
                  ¡Excelente trabajo! Has finalizado esta lectura.
                </Text>
              </View>
            )}

            <PrimaryButton
              title={studied ? 'Lección completada ✓' : 'Marcar como estudiada'}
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
    marginTop: 8,
    fontWeight: '700',
  },
  completedBox: {
    backgroundColor: palette.greenBg,
    borderRadius: 12,
    padding: 13,
    marginTop: 12,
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
