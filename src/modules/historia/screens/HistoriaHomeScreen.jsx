import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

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

const LOCAL_PROGRESS_KEY = 'virtu_historia_lecturas_locales';
const LOCAL_RESET_KEY = 'virtu_historia_progreso_reiniciado';

const LECCIONES_COMPLEMENTARIAS = [
  {
    id: 'local-revolucion-haitiana',
    titulo: 'La Revolución Haitiana',
    descripcion: 'La lucha por la libertad y la independencia de Haití.',
    unidadTitulo: 'Revoluciones e independencias',
    unidadId: 'local-revoluciones',
    esComplementaria: true,
    tieneCuestionario: false,
    contenido: {
      introduccion:
        'La Revolución Haitiana fue un proceso histórico que permitió a Haití convertirse en el primer Estado independiente de América Latina y el Caribe surgido de una revolución de personas esclavizadas.',
      desarrollo:
        'El movimiento comenzó en 1791 en la colonia francesa de Saint-Domingue. Sus protagonistas lucharon contra la esclavitud y el dominio colonial. Entre sus figuras destacadas estuvo Toussaint Louverture. Finalmente, Haití declaró su independencia en 1804.',
      importancia:
        'Este acontecimiento transformó la historia del Caribe y se convirtió en un símbolo de lucha por la libertad y la igualdad.',
    },
  },
  {
    id: 'local-independencia-america-latina',
    titulo: 'Independencia de América Latina',
    descripcion: 'Los procesos que transformaron el continente americano.',
    unidadTitulo: 'Revoluciones e independencias',
    unidadId: 'local-revoluciones',
    esComplementaria: true,
    tieneCuestionario: false,
    contenido: {
      introduccion:
        'Durante el siglo XIX, diferentes territorios de América Latina iniciaron procesos de independencia frente a las potencias coloniales europeas.',
      desarrollo:
        'Las ideas ilustradas, la independencia de Estados Unidos y la Revolución Francesa influyeron en los movimientos independentistas. Figuras como Simón Bolívar y José de San Martín participaron en importantes campañas libertadoras.',
      importancia:
        'Estos procesos dieron origen a nuevos Estados y modificaron la organización política y social de América Latina.',
    },
  },
  {
    id: 'local-revolucion-rusa',
    titulo: 'La Revolución Rusa',
    descripcion: 'El fin del zarismo y el nacimiento de un nuevo sistema político.',
    unidadTitulo: 'Transformaciones del siglo XX',
    unidadId: 'local-siglo-xx',
    esComplementaria: true,
    tieneCuestionario: false,
    contenido: {
      introduccion:
        'La Revolución Rusa de 1917 transformó profundamente la política, la economía y la sociedad de Rusia.',
      desarrollo:
        'La población enfrentaba desigualdad, pobreza y dificultades agravadas por la Primera Guerra Mundial. En febrero cayó el gobierno zarista y en octubre los bolcheviques tomaron el poder bajo el liderazgo de Lenin.',
      importancia:
        'La revolución condujo a la formación de la Unión Soviética y tuvo una gran influencia en la política mundial durante el siglo XX.',
    },
  },
  {
    id: 'local-descolonizacion-africa',
    titulo: 'La descolonización de África',
    descripcion: 'La independencia de los pueblos africanos.',
    unidadTitulo: 'Transformaciones del siglo XX',
    unidadId: 'local-siglo-xx',
    esComplementaria: true,
    tieneCuestionario: false,
    contenido: {
      introduccion:
        'La descolonización africana fue el proceso mediante el cual numerosos territorios del continente consiguieron su independencia de las potencias europeas.',
      desarrollo:
        'Después de la Segunda Guerra Mundial crecieron los movimientos nacionalistas y las demandas de autodeterminación. Países como Ghana y Argelia protagonizaron procesos importantes de independencia.',
      importancia:
        'La descolonización modificó el mapa político africano y permitió la creación de numerosos Estados independientes.',
    },
  },
  {
    id: 'local-caida-muro-berlin',
    titulo: 'La caída del Muro de Berlín',
    descripcion: 'Un acontecimiento que simbolizó el final de la Guerra Fría.',
    unidadTitulo: 'Transformaciones del siglo XX',
    unidadId: 'local-siglo-xx',
    esComplementaria: true,
    tieneCuestionario: false,
    contenido: {
      introduccion:
        'El Muro de Berlín fue construido en 1961 para separar Berlín Oriental y Berlín Occidental durante la Guerra Fría.',
      desarrollo:
        'Durante décadas representó la división ideológica entre el bloque socialista y el bloque capitalista. En 1989, las protestas ciudadanas y los cambios políticos permitieron la apertura de sus fronteras.',
      importancia:
        'Su caída simbolizó el debilitamiento de la división europea y fue uno de los acontecimientos que marcaron el final de la Guerra Fría.',
    },
  },
];

function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

async function obtenerProgresoLocal() {
  try {
    const value = await AsyncStorage.getItem(LOCAL_PROGRESS_KEY);
    const parsed = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function HistoriaHomeScreen({ navigation }) {
  const [content, setContent] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lecturasLocales, setLecturasLocales] = useState([]);
  const [progresoReiniciado, setProgresoReiniciado] = useState(false);

  // CARGAR INFORMACIÓN Y PROGRESO.

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [data, session, localProgress, resetValue] = await Promise.all([
        getHistoria(),
        getSession(),
        obtenerProgresoLocal(),
        AsyncStorage.getItem(LOCAL_RESET_KEY),
      ]);

      setContent(data);
      setUser(session?.user ?? null);
      setLecturasLocales(localProgress);
      setProgresoReiniciado(resetValue === 'true');
    } catch (err) {
      setError(err.message || 'No se pudo cargar el contenido de Historia.');
    } finally {
      setLoading(false);
    }
  }, []);

  // ACTUALIZAR AL REGRESAR A LA PANTALLA.

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // UNIDADES ORIGINALES.

  const unidadesOriginales = useMemo(() => content?.unidades ?? [], [content]);

  // LECCIONES DEL SERVIDOR.

  const leccionesOriginales = useMemo(
    () =>
      unidadesOriginales.flatMap((unit) =>
        (unit.lecciones ?? []).map((lesson) => ({
          ...lesson,
          unidadTitulo: unit.titulo,
          unidadId: unit.id,
          esComplementaria: false,
        })),
      ),
    [unidadesOriginales],
  );

  // EVITAR DUPLICADOS.

  const complementariasFiltradas = useMemo(() => {
    const titulosOriginales = new Set(
      leccionesOriginales.map((lesson) => normalizar(lesson.titulo)),
    );

    return LECCIONES_COMPLEMENTARIAS.filter(
      (lesson) => !titulosOriginales.has(normalizar(lesson.titulo)),
    );
  }, [leccionesOriginales]);

  // ESTADO DE LAS COMPLEMENTARIAS.

  const complementariasActualizadas = useMemo(
    () =>
      complementariasFiltradas.map((lesson) => ({
        ...lesson,
        estado: lecturasLocales.includes(String(lesson.id)) ? 'ESTUDIADO' : 'PENDIENTE',
      })),
    [complementariasFiltradas, lecturasLocales],
  );

  // AGRUPAR COMPLEMENTARIAS.

  const unidadesComplementarias = useMemo(() => {
    const grupos = {};

    complementariasActualizadas.forEach((lesson) => {
      if (!grupos[lesson.unidadId]) {
        grupos[lesson.unidadId] = {
          id: lesson.unidadId,
          titulo: lesson.unidadTitulo,
          descripcion: 'Explora nuevos acontecimientos que transformaron la historia mundial.',
          lecciones: [],
          esComplementaria: true,
        };
      }

      grupos[lesson.unidadId].lecciones.push(lesson);
    });

    return Object.values(grupos);
  }, [complementariasActualizadas]);

  // COMBINAR UNIDADES.

  const units = useMemo(
    () => [...unidadesOriginales, ...unidadesComplementarias],
    [unidadesOriginales, unidadesComplementarias],
  );

  const lessons = useMemo(
    () => [...leccionesOriginales, ...complementariasActualizadas],
    [leccionesOriginales, complementariasActualizadas],
  );

  // DETERMINAR SI UNA LECCIÓN ESTÁ ESTUDIADA.

  const estaEstudiada = useCallback(
    (lesson) => {
      if (progresoReiniciado) {
        return lecturasLocales.includes(String(lesson.id));
      }

      if (lesson.esComplementaria) {
        return lecturasLocales.includes(String(lesson.id));
      }

      return (lesson.estadoEstudiante ?? lesson.estado) === 'ESTUDIADO';
    },
    [progresoReiniciado, lecturasLocales],
  );

  // CALCULAR PROGRESO.

  const studied = lessons.filter(estaEstudiada).length;
  const totalLessons = lessons.length;

  const progress = totalLessons ? Math.round((studied / totalLessons) * 100) : 0;

  // REINICIAR PROGRESO COMPLETO LOCAL.

  const reiniciarProgreso = async () => {
    try {
      setError('');
      setNotice('');

      // GUARDAR EL ESTADO DE REINICIO.

      await AsyncStorage.setItem(LOCAL_RESET_KEY, 'true');

      // ELIMINAR TODAS LAS LECTURAS ANTERIORES.

      await AsyncStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify([]));

      // ACTUALIZAR LA PANTALLA.

      setLecturasLocales([]);
      setProgresoReiniciado(true);

      setNotice(
        '¡Progreso reiniciado! Todos los temas están pendientes. Puedes comenzar nuevamente.',
      );
    } catch {
      setError('No se pudo reiniciar el progreso.');
    }
  };

  // CERRAR SESIÓN.

  const logout = async () => {
    try {
      await clearSession();

      navigation.getParent()?.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch {
      setError('No se pudo cerrar la sesión.');
    }
  };

  // ABRIR LECCIÓN.

  const abrirLeccion = (lesson) => {
    const lessonList = lessons.map((item) => ({
      id: item.id,
      titulo: item.titulo,
      esComplementaria: Boolean(item.esComplementaria),
      localLesson: item.esComplementaria ? item : null,
    }));

    navigation.navigate('Leccion', {
      lessonId: lesson.id,
      lessonTitle: lesson.titulo,
      lessonList,
      esComplementaria: Boolean(lesson.esComplementaria),
      localLesson: lesson.esComplementaria ? lesson : null,
    });
  };

  if (loading) {
    return <LoadingState message="Preparando tu aula de Historia..." />;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        {/* CABECERA */}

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

        {/* PRESENTACIÓN */}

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
            {/* PROGRESO */}

            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <View>
                  <Text style={styles.sectionLabel}>TU PROGRESO</Text>

                  <Text style={styles.progressTitle}>
                    {studied} de {totalLessons} lecciones estudiadas
                  </Text>
                </View>

                <Text style={styles.progressNumber}>{progress}%</Text>
              </View>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progress}%` }]} />
              </View>
            </View>

            {/* MENSAJE */}

            {notice ? <Text style={styles.notice}>{notice}</Text> : null}

            {/* REINICIAR PROGRESO */}

            <View style={styles.resetContainer}>
              <PrimaryButton
                title="↻ Reiniciar progreso desde cero"
                secondary
                onPress={reiniciarProgreso}
                style={styles.resetButton}
              />

              <Text style={styles.resetDescription}>
                Comienza nuevamente y vuelve a estudiar todos los temas.
              </Text>
            </View>

            {/* RESUMEN */}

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

            {/* UNIDADES */}

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionLabel}>TU RUTA DE APRENDIZAJE</Text>

                <Text style={styles.sectionTitle}>Unidades de estudio</Text>
              </View>
            </View>

            {units.length === 0 ? (
              <EmptyState
                title="Todavía no hay unidades"
                message="El contenido de Historia aparecerá aquí cuando esté disponible."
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

                  {(unit.lecciones ?? []).map((lesson) => {
                    const estudiada = estaEstudiada(lesson);

                    return (
                      <View key={lesson.id} style={styles.lessonRow}>
                        <View style={styles.lessonInfo}>
                          <Text style={styles.lessonTitle}>{lesson.titulo}</Text>

                          <Text style={styles.lessonMeta}>
                            {lesson.esComplementaria
                              ? 'Lectura complementaria'
                              : lesson.tieneCuestionario
                                ? 'Incluye cuestionario'
                                : 'Lectura y aprendizaje'}
                          </Text>

                          {lesson.esComplementaria ? (
                            <Text style={styles.complementaryLabel}>MATERIAL ADICIONAL</Text>
                          ) : null}

                          <Status studied={estudiada} />
                        </View>

                        <PrimaryButton
                          title="Abrir"
                          secondary
                          onPress={() => abrirLeccion(lesson)}
                          style={styles.openButton}
                        />
                      </View>
                    );
                  })}
                </Panel>
              ))
            )}

            {/* HERRAMIENTAS */}

            <View style={styles.sectionHeader}>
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

// ESTILOS.

const styles = StyleSheet.create({
  content: {
    paddingBottom: 28,
  },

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

  brandDot: {
    color: palette.accent,
  },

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

  heroEmoji: {
    fontSize: 76,
  },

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

  notice: {
    color: palette.primaryDark,
    backgroundColor: palette.primarySoft,
    marginHorizontal: 18,
    marginBottom: 13,
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    fontWeight: '700',
  },

  resetContainer: {
    marginHorizontal: 18,
    marginBottom: 16,
  },

  resetButton: {
    minHeight: 48,
  },

  resetDescription: {
    color: palette.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 7,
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

  quickIcon: {
    fontSize: 20,
  },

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

  unitCard: {
    padding: 15,
  },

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

  unitTitleWrap: {
    flex: 1,
  },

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

  lessonInfo: {
    flex: 1,
    gap: 5,
  },

  lessonTitle: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: '800',
  },

  lessonMeta: {
    color: palette.muted,
    fontSize: 12,
  },

  complementaryLabel: {
    color: palette.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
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

  toolButton: {
    alignItems: 'flex-start',
  },

  footer: {
    textAlign: 'center',
    color: palette.muted,
    fontSize: 12,
    marginTop: 22,
  },
});
