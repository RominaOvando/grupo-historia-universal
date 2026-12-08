import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { clearSession, getSession } from '../services/sessionService';

import {
  getCursosDocente,
  getEstudiantesCurso,
  getHistoria,
  getDetalleEstudianteLeccion,
} from '../services/historiaService';

import {
  EmptyState,
  ErrorState,
  Heading,
  LoadingState,
  Panel,
  PrimaryButton,
  Screen,
  SmallAction,
  palette,
} from '../components/HistoriaUI';

// ESTUDIANTES LOCALES DE DEMOSTRACIÓN.
// Sofía NO se agrega aquí porque ya existe como estudiante real.

const DEMO_STUDENTS_A = [
  {
    id: 'demo-a-02',
    estudianteId: 'demo-a-02',
    username: 'andres.castillo',
    nombreCompleto: 'Andrés Castillo',
    cuestionariosRealizados: 0,
    porcentajeAvance: 0,
    promedioNotas: '—',
    demoLocal: true,
  },
  {
    id: 'demo-a-03',
    estudianteId: 'demo-a-03',
    username: 'lucia.gonzales',
    nombreCompleto: 'Lucía Gonzales',
    cuestionariosRealizados: 0,
    porcentajeAvance: 0,
    promedioNotas: '—',
    demoLocal: true,
  },
  {
    id: 'demo-a-04',
    estudianteId: 'demo-a-04',
    username: 'mateo.rivera',
    nombreCompleto: 'Mateo Rivera',
    cuestionariosRealizados: 0,
    porcentajeAvance: 0,
    promedioNotas: '—',
    demoLocal: true,
  },
];

const DEMO_STUDENTS_B = [
  {
    id: 'demo-b-01',
    estudianteId: 'demo-b-01',
    username: 'camila.fernandez',
    nombreCompleto: 'Camila Fernández',
    cuestionariosRealizados: 0,
    porcentajeAvance: 0,
    promedioNotas: '—',
    demoLocal: true,
  },
  {
    id: 'demo-b-02',
    estudianteId: 'demo-b-02',
    username: 'diego.martinez',
    nombreCompleto: 'Diego Martínez',
    cuestionariosRealizados: 0,
    porcentajeAvance: 0,
    promedioNotas: '—',
    demoLocal: true,
  },
  {
    id: 'demo-b-03',
    estudianteId: 'demo-b-03',
    username: 'valentina.rojas',
    nombreCompleto: 'Valentina Rojas',
    cuestionariosRealizados: 0,
    porcentajeAvance: 0,
    promedioNotas: '—',
    demoLocal: true,
  },
  {
    id: 'demo-b-04',
    estudianteId: 'demo-b-04',
    username: 'sebastian.morales',
    nombreCompleto: 'Sebastián Morales',
    cuestionariosRealizados: 0,
    porcentajeAvance: 0,
    promedioNotas: '—',
    demoLocal: true,
  },
  {
    id: 'demo-b-05',
    estudianteId: 'demo-b-05',
    username: 'daniela.flores',
    nombreCompleto: 'Daniela Flores',
    cuestionariosRealizados: 0,
    porcentajeAvance: 0,
    promedioNotas: '—',
    demoLocal: true,
  },
];

function displayValue(value, fallback = '—') {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }

  if (typeof value === 'object') {
    return String(
      value.titulo ??
        value.nombre ??
        value.nombreCompleto ??
        value.texto ??
        value.descripcion ??
        fallback,
    );
  }

  return String(value);
}

function getArray(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  return [];
}

function getLessonId(lesson) {
  return lesson?.id ?? lesson?.leccionId ?? lesson?._id;
}

function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function isCourseB(course) {
  const name = normalize(course?.nombre ?? course?.titulo);

  return (
    name.includes('4to medio b') || name.includes('4 medio b') || name.includes('cuarto medio b')
  );
}

function isQaStudent(student) {
  const qaPattern = /(^|[\s._-])qa($|[\s._-])/i;

  return [student?.nombreCompleto, student?.username, student?.email, student?.correo].some(
    (value) => typeof value === 'string' && qaPattern.test(value),
  );
}

function isHistoryStudent(student) {
  const subject = normalize(
    student?.materia?.nombre ??
      student?.asignatura?.nombre ??
      student?.nombreMateria ??
      student?.asignatura ??
      student?.materia,
  );

  if (!subject) return true;

  return !['quimica', 'ingles', 'fisica', 'biologia'].some((item) => subject.includes(item));
}

// EVITA DUPLICADOS ENTRE ESTUDIANTES REALES Y FICTICIOS.

function mergeStudents(realStudents, demoStudents) {
  const resultado = [...realStudents];

  const identificadores = new Set();

  realStudents.forEach((student) => {
    const nombre = normalize(student.nombreCompleto ?? student.nombre);

    const usuario = normalize(student.username ?? student.email ?? student.correo);

    if (nombre) identificadores.add(nombre);
    if (usuario) identificadores.add(usuario);
  });

  demoStudents.forEach((student) => {
    const nombre = normalize(student.nombreCompleto);
    const usuario = normalize(student.username);

    if ((nombre && identificadores.has(nombre)) || (usuario && identificadores.has(usuario))) {
      return;
    }

    resultado.push(student);

    if (nombre) identificadores.add(nombre);
    if (usuario) identificadores.add(usuario);
  });

  return resultado;
}

function getDemoStudents(course) {
  return isCourseB(course) ? DEMO_STUDENTS_B : DEMO_STUDENTS_A;
}

function getQuestionnaireCount(student) {
  const count =
    student?.cuestionariosRealizados ??
    student?.cantidadCuestionariosRealizados ??
    student?.cuestionariosCompletados ??
    student?.evaluacionesRealizadas ??
    student?.quizzesRealizados;

  return count === undefined || count === null ? '—' : String(count);
}

export default function TeacherDashboardScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [units, setUnits] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [courseData, historyData, session] = await Promise.all([
        getCursosDocente(),
        getHistoria(),
        getSession(),
      ]);

      setCourses(getArray(courseData, 'cursos'));
      setUnits(getArray(historyData, 'unidades'));
      setUser(session?.user ?? null);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el panel docente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (active) load();
    });

    return () => {
      active = false;
    };
  }, [load]);

  // CARGAR ESTUDIANTES DE CADA CURSO.

  const openCourse = async (course) => {
    setSelectedCourse(course);
    setSelectedStudent(null);
    setDetail(null);
    setStudents([]);
    setError('');
    setLoading(true);

    try {
      let realStudents = [];

      try {
        const data = await getEstudiantesCurso(course.id ?? course.cursoId);

        realStudents = getArray(data, 'estudiantes')
          .filter((student) => !isQaStudent(student))
          .filter(isHistoryStudent);

        setSelectedCourse(data?.curso ?? course);
      } catch (err) {
        if (!isCourseB(course)) throw err;
      }

      const studentsWithDemo = mergeStudents(realStudents, getDemoStudents(course));

      setStudents(studentsWithDemo);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los estudiantes.');
    } finally {
      setLoading(false);
    }
  };

  const openStudent = (student) => {
    setSelectedStudent(student);
    setDetail(null);
    setError('');
  };

  const lessons = units.flatMap((unit) => getArray(unit, 'lecciones'));

  // CONSULTAR RESULTADOS DE UNA LECCIÓN.

  const openDetail = async (lesson) => {
    if (!selectedStudent) return;

    if (selectedStudent.demoLocal) {
      setDetail({
        demoLocal: true,
        leccion: lesson?.titulo ?? lesson?.nombre ?? 'Lección',
        estudiante: selectedStudent.nombreCompleto,
        notaVigente: '—',
        aciertosTotales: '—',
        desaciertosTotales: '—',
        detallePreguntas: [],
      });

      return;
    }

    const studentId =
      selectedStudent.estudianteId ?? selectedStudent.id ?? selectedStudent.usuarioId;

    const lessonId = getLessonId(lesson);

    if (!studentId || !lessonId) {
      setError('No se encontró el identificador del estudiante o de la lección.');
      return;
    }

    setError('');
    setDetail(null);
    setLoading(true);

    try {
      const result = await getDetalleEstudianteLeccion(studentId, lessonId);

      setDetail(result?.data ?? result);
    } catch (err) {
      setError(err.message || 'No se pudieron consultar los resultados.');
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await clearSession();

      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch {
      setError('No se pudo cerrar la sesión correctamente.');
    }
  };

  if (loading && courses.length === 0) {
    return <LoadingState message="Preparando el panel docente..." />;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brand}>VIRTU · DOCENTE</Text>

            <Text style={styles.welcome}>
              Hola, {displayValue(user?.nombreCompleto ?? user?.nombre, 'docente')}
            </Text>
          </View>

          <SmallAction title="Cerrar sesión" onPress={logout} />
        </View>

        <Heading
          eyebrow="Supervisión académica"
          title="Panel docente"
          subtitle="Consulta los estudiantes y revisa sus resultados de Historia."
        />

        {error ? (
          <ErrorState
            message={error}
            onRetry={selectedCourse ? () => openCourse(selectedCourse) : load}
          />
        ) : null}

        {/* CURSOS */}

        {!selectedCourse && (
          <>
            <Text style={styles.sectionLabel}>MIS CURSOS</Text>

            {courses.length === 0 ? (
              <EmptyState
                title="No hay cursos asignados"
                message="No se encontraron cursos asociados a esta cuenta docente."
              />
            ) : (
              courses.map((course, index) => (
                <Panel key={course.id ?? course.cursoId ?? index}>
                  <Text style={styles.courseTitle}>
                    {displayValue(course.nombre ?? course.titulo, 'Curso')}
                  </Text>

                  <Text style={styles.courseSubtitle}>Consulta los estudiantes y su progreso.</Text>

                  <PrimaryButton
                    title="Ver estudiantes"
                    onPress={() => openCourse(course)}
                    style={styles.action}
                  />
                </Panel>
              ))
            )}
          </>
        )}

        {/* LISTA DE ESTUDIANTES */}

        {selectedCourse && !selectedStudent && (
          <>
            <View style={styles.backRow}>
              <SmallAction
                title="← Todos los cursos"
                onPress={() => {
                  setSelectedCourse(null);
                  setStudents([]);
                  setError('');
                }}
              />

              <Text style={styles.courseHeading}>
                {displayValue(selectedCourse.nombre ?? selectedCourse.titulo)}
              </Text>
            </View>

            <Text style={styles.sectionLabel}>ESTUDIANTES DEL CURSO</Text>

            {loading ? (
              <LoadingState message="Cargando estudiantes..." />
            ) : students.length === 0 ? (
              <EmptyState title="Curso sin estudiantes" message="No se encontraron estudiantes." />
            ) : (
              students.map((student, index) => (
                <Pressable
                  key={student.estudianteId ?? student.id ?? index}
                  style={styles.studentCard}
                  onPress={() => openStudent(student)}
                >
                  <View style={styles.studentAvatar}>
                    <Text style={styles.avatarText}>
                      {displayValue(student.nombreCompleto, 'E').charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.studentInfo}>
                    <Text style={styles.studentName}>
                      {displayValue(student.nombreCompleto, 'Estudiante')}
                    </Text>

                    <Text style={styles.studentMeta}>
                      {displayValue(student.porcentajeAvance, '0')}% de avance
                      {' · '}
                      Promedio {displayValue(student.promedioNotas)}
                    </Text>
                  </View>

                  <View pointerEvents="none">
                    <PrimaryButton title="Ver" secondary />
                  </View>
                </Pressable>
              ))
            )}
          </>
        )}

        {/* PERFIL DEL ESTUDIANTE */}

        {selectedStudent && (
          <>
            <View style={styles.backRow}>
              <SmallAction
                title="← Estudiantes"
                onPress={() => {
                  setSelectedStudent(null);
                  setDetail(null);
                  setError('');
                }}
              />

              <Text style={styles.courseHeading}>
                {displayValue(selectedStudent.nombreCompleto)}
              </Text>
            </View>

            <Panel>
              <Text style={styles.studentUsername}>
                @{displayValue(selectedStudent.username, 'usuario')}
              </Text>

              <View style={styles.studentStats}>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{getQuestionnaireCount(selectedStudent)}</Text>
                  <Text style={styles.statLabel}>Cuestionarios realizados</Text>
                </View>

                <View style={styles.stat}>
                  <Text style={styles.statValue}>
                    {displayValue(selectedStudent.porcentajeAvance, '0')}%
                  </Text>
                  <Text style={styles.statLabel}>Avance total</Text>
                </View>

                <View style={styles.stat}>
                  <Text style={styles.statValue}>
                    {displayValue(selectedStudent.promedioNotas)}
                  </Text>
                  <Text style={styles.statLabel}>Promedio</Text>
                </View>
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(
                        100,
                        Math.max(0, Number(selectedStudent.porcentajeAvance) || 0),
                      )}%`,
                    },
                  ]}
                />
              </View>
            </Panel>

            <Text style={styles.sectionLabel}>REVISAR RESULTADOS POR LECCIÓN</Text>

            {lessons.length === 0 ? (
              <EmptyState
                title="No hay lecciones disponibles"
                message="No se encontraron lecciones para consultar."
              />
            ) : (
              lessons.map((lesson, index) => (
                <View key={getLessonId(lesson) ?? index} style={styles.lessonButtonRow}>
                  <Text style={styles.lessonName}>
                    {displayValue(lesson.titulo ?? lesson.nombre, 'Lección')}
                  </Text>

                  <SmallAction title="Ver resultados" onPress={() => openDetail(lesson)} />
                </View>
              ))
            )}

            {loading ? <LoadingState message="Consultando resultados..." /> : null}

            {detail && (
              <Panel>
                <Text style={styles.detailTitle}>
                  {displayValue(detail.leccion, 'Resultados de la lección')}
                </Text>

                <Text style={styles.detailSubtitle}>
                  Resultados de {displayValue(detail.estudiante, 'estudiante')}
                </Text>

                <View style={styles.studentStats}>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{displayValue(detail.notaVigente)}</Text>
                    <Text style={styles.statLabel}>Nota vigente</Text>
                  </View>

                  <View style={styles.stat}>
                    <Text style={styles.statValue}>
                      {displayValue(detail.aciertosTotales, '0')}
                    </Text>
                    <Text style={styles.statLabel}>Aciertos</Text>
                  </View>

                  <View style={styles.stat}>
                    <Text style={styles.statValue}>
                      {displayValue(detail.desaciertosTotales, '0')}
                    </Text>
                    <Text style={styles.statLabel}>Desaciertos</Text>
                  </View>
                </View>

                {getArray(detail, 'detallePreguntas').length === 0 ? (
                  <EmptyState
                    title="Sin detalle de respuestas"
                    message={
                      detail.demoLocal
                        ? 'Este perfil de demostración no tiene resultados reales registrados.'
                        : 'El servidor no devolvió el detalle de las preguntas.'
                    }
                  />
                ) : (
                  getArray(detail, 'detallePreguntas').map((item, index) => (
                    <View key={item.id ?? index} style={styles.questionDetail}>
                      <Text style={styles.questionText}>
                        {index + 1}. {displayValue(item.enunciado ?? item.pregunta, 'Pregunta')}
                      </Text>

                      <Text style={styles.answerText}>
                        Respuesta del estudiante:{' '}
                        {displayValue(
                          item.respuestaDadaTexto ?? item.respuestaDada,
                          'Sin respuesta',
                        )}
                      </Text>

                      <Text style={styles.answerText}>
                        Respuesta correcta:{' '}
                        {displayValue(
                          item.respuestaCorrectaTexto ?? item.respuestaCorrecta,
                          'No disponible',
                        )}
                      </Text>
                    </View>
                  ))
                )}
              </Panel>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 28,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  welcome: {
    color: palette.ink,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 4,
  },
  sectionLabel: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    marginHorizontal: 20,
    marginBottom: 10,
    marginTop: 6,
  },
  courseTitle: {
    color: palette.ink,
    fontSize: 19,
    fontWeight: '900',
  },
  courseSubtitle: {
    color: palette.muted,
    fontSize: 14,
    marginTop: 5,
  },
  action: {
    marginTop: 14,
  },
  backRow: {
    marginHorizontal: 18,
    marginBottom: 14,
    gap: 10,
  },
  courseHeading: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: '900',
  },
  studentCard: {
    marginHorizontal: 18,
    marginBottom: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  studentAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: palette.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: palette.primary,
    fontSize: 18,
    fontWeight: '900',
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: '900',
  },
  studentMeta: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 3,
  },
  studentUsername: {
    color: palette.muted,
    fontSize: 13,
  },
  studentStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 14,
    marginBottom: 10,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    color: palette.ink,
    fontSize: 20,
    fontWeight: '900',
  },
  statLabel: {
    color: palette.muted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
  progressTrack: {
    height: 8,
    backgroundColor: palette.border,
    borderRadius: 20,
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: palette.primary,
  },
  lessonButtonRow: {
    marginHorizontal: 18,
    padding: 13,
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 13,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  lessonName: {
    flex: 1,
    color: palette.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  detailTitle: {
    color: palette.ink,
    fontSize: 19,
    fontWeight: '900',
  },
  detailSubtitle: {
    color: palette.muted,
    fontSize: 13,
    marginTop: 4,
  },
  questionDetail: {
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: 12,
    marginTop: 12,
  },
  questionText: {
    color: palette.ink,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  answerText: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
});
