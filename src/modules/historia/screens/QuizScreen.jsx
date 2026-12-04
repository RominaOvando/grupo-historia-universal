
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  finalizarCuestionario,
  iniciarCuestionario,
  responderPregunta,
} from '../services/historiaService';

import {
  EmptyState,
  ErrorState,
  Heading,
  LoadingState,
  Panel,
  PrimaryButton,
  Screen,
  palette,
} from '../components/HistoriaUI';

export default function QuizScreen({ route, navigation }) {
  const { quizId, lessonTitle } = route.params;

  const [attempt, setAttempt] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(300);

  const answerInFlight = useRef(false);
  const finishInFlight = useRef(false);
  const autoFinishStarted = useRef(false);

  // =====================================================
  // 1. INICIAR CUESTIONARIO
  // =====================================================

  useEffect(() => {
    let active = true;

    iniciarCuestionario(quizId)
      .then((data) => {
        if (active) {
          setAttempt(data);
          setTimeRemaining(Number(data.tiempoLimiteSegundos) || 300);
        }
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
  }, [quizId]);

  const questions = attempt?.preguntas ?? [];
  const question = questions[questionIndex];

  // =====================================================
  // 2. CONFIRMAR RESPUESTA
  // =====================================================

  const confirmAnswer = async () => {
    // Impedir respuestas vacías o envíos duplicados.
    if (
      !question ||
      selected == null ||
      feedback ||
      sending ||
      answerInFlight.current ||
      timeRemaining <= 0
    ) {
      return;
    }

    answerInFlight.current = true;
    setSending(true);
    setError('');

    try {
      const response = await responderPregunta(
        attempt.intentoId,
        question.id,
        selected
      );

      setFeedback(response);
    } catch (err) {
      setError(err.message);
    } finally {
      answerInFlight.current = false;
      setSending(false);
    }
  };

  // =====================================================
  // 3. AVANZAR A LA SIGUIENTE PREGUNTA
  // =====================================================

  const nextQuestion = () => {
    // No permitir avanzar sin confirmar la respuesta.
    if (
      !feedback ||
      sending ||
      timeRemaining <= 0 ||
      questionIndex >= questions.length - 1
    ) {
      return;
    }

    setSelected(null);
    setFeedback(null);
    setError('');

    setQuestionIndex((current) => current + 1);
  };

  // =====================================================
  // 4. FINALIZAR CUESTIONARIO
  // =====================================================

  const finish = useCallback(async () => {
    if (
      !attempt?.intentoId ||
      finishInFlight.current ||
      answerInFlight.current ||
      sending ||
      result
    ) {
      return;
    }

    finishInFlight.current = true;
    setSending(true);
    setError('');

    try {
      const data = await finalizarCuestionario(attempt.intentoId);

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      finishInFlight.current = false;
      setSending(false);
    }
  }, [attempt, sending, result]);

  // =====================================================
  // 5. CRONÓMETRO
  // =====================================================

  useEffect(() => {
    if (loading || !attempt || result) {
      return undefined;
    }

    const timer = setInterval(() => {
      setTimeRemaining((remaining) => {
        if (remaining <= 1) {
          return 0;
        }

        return remaining - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [attempt, loading, result]);

  // =====================================================
  // 6. FINALIZACIÓN AUTOMÁTICA AL AGOTARSE EL TIEMPO
  // =====================================================

  useEffect(() => {
    if (
      loading ||
      !attempt ||
      result ||
      timeRemaining !== 0 ||
      sending ||
      answerInFlight.current ||
      autoFinishStarted.current
    ) {
      return;
    }

    autoFinishStarted.current = true;

    setSelected(null);

    finish();
  }, [attempt, finish, loading, result, sending, timeRemaining]);

  // =====================================================
  // 7. ESTADOS DE CARGA Y ERROR
  // =====================================================

  if (loading) {
    return <LoadingState message="Preparando tu cuestionario..." />;
  }

  if (error && !attempt) {
    return (
      <Screen>
        <ErrorState
          message={error}
          onRetry={() =>
            navigation.replace('Cuestionario', {
              quizId,
              lessonTitle,
            })
          }
        />
      </Screen>
    );
  }

  if (!attempt || !questions.length) {
    return (
      <Screen>
        <EmptyState
          title="Cuestionario no disponible"
          message="El servidor no devolvió preguntas para esta evaluación."
        />
      </Screen>
    );
  }

  // =====================================================
  // 8. RESULTADOS FINALES
  // =====================================================

  if (result) {
    return (
      <Screen>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.resultHero}>
            <Text style={styles.resultEmoji}>
              {result.aprobado ? '🎉' : '📘'}
            </Text>

            <Text style={styles.resultTitle}>
              {result.aprobado
                ? '¡Excelente trabajo!'
                : 'Sigue practicando'}
            </Text>

            <Text style={styles.resultSubtitle}>
              {result.aprobado
                ? 'Has aprobado el cuestionario.'
                : 'Todavía puedes repasar y volver a intentarlo.'}
            </Text>

            <Text style={styles.grade}>
              {result.calificacion ?? '—'}
            </Text>

            <Text style={styles.gradeLabel}>
              CALIFICACIÓN
            </Text>
          </View>

          <Panel>
            <View style={styles.resultStats}>
              <View style={styles.resultStat}>
                <Text style={styles.statNumber}>
                  {result.aciertos ?? 0}
                </Text>
                <Text style={styles.statLabel}>Aciertos</Text>
              </View>

              <View style={styles.resultStat}>
                <Text style={styles.statNumber}>
                  {result.totalPreguntas ?? questions.length}
                </Text>
                <Text style={styles.statLabel}>Preguntas</Text>
              </View>

              <View style={styles.resultStat}>
                <Text
                  style={[
                    styles.statNumber,
                    {
                      color: result.aprobado
                        ? palette.green
                        : palette.red,
                    },
                  ]}
                >
                  {result.aprobado ? 'APROBADO' : 'NO APROBADO'}
                </Text>

                <Text style={styles.statLabel}>Resultado</Text>
              </View>
            </View>
          </Panel>

          {(result.retroalimentacion ?? []).map((item, index) => (
            <Panel key={`${item.preguntaId}-${index}`}>
              <Text style={styles.reviewQuestion}>
                {index + 1}. {item.enunciado}
              </Text>

              <Text
                style={[
                  styles.reviewStatus,
                  {
                    color: item.acerto
                      ? palette.green
                      : palette.red,
                  },
                ]}
              >
                {item.acerto
                  ? 'Respuesta correcta'
                  : 'Respuesta incorrecta'}
              </Text>

              {!!item.solucion && (
                <Text style={styles.reviewSolution}>
                  {item.solucion}
                </Text>
              )}
            </Panel>
          ))}

          <PrimaryButton
            title="Volver a Historia"
            onPress={() => navigation.popToTop()}
          />
        </ScrollView>
      </Screen>
    );
  }

  // =====================================================
  // 9. PREGUNTA NO DISPONIBLE
  // =====================================================

  if (!question) {
    return (
      <Screen>
        <LoadingState message="Cargando siguiente pregunta..." />
      </Screen>
    );
  }

  // =====================================================
  // 10. PANTALLA PRINCIPAL DEL CUESTIONARIO
  // =====================================================

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Heading
          eyebrow="Evaluación de Historia"
          title={lessonTitle || 'Cuestionario'}
          subtitle="Lee cada pregunta y selecciona una sola respuesta."
        />

        <Panel>
          <View style={styles.progressHeader}>
            <Text style={styles.questionCount}>
              PREGUNTA {questionIndex + 1} DE {questions.length}
            </Text>

            <Text style={styles.questionCount}>
              Intento #{attempt.numeroIntento ?? 1}
            </Text>
          </View>

          {/* CRONÓMETRO */}

          <View style={styles.timerRow}>
            <Text style={styles.timerLabel}>
              Tiempo restante
            </Text>

            <Text
              style={[
                styles.timerValue,
                timeRemaining <= 30 && styles.timerUrgent,
              ]}
            >
              {`${String(Math.floor(timeRemaining / 60)).padStart(2, '0')}:${String(
                timeRemaining % 60
              ).padStart(2, '0')}`}
            </Text>
          </View>

          {timeRemaining === 0 && (
            <Text style={styles.errorText}>
              Se agotó el tiempo. El sistema está finalizando tu evaluación.
            </Text>
          )}

          {/* BARRA DE PROGRESO */}

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${
                    ((questionIndex + 1) / questions.length) * 100
                  }%`,
                },
              ]}
            />
          </View>

          {/* ENUNCIADO */}

          <Text style={styles.questionText}>
            {question.enunciado}
          </Text>

          {/* OPCIONES DE RESPUESTA */}

          {(question.opciones ?? []).map((option, index) => {
            const active = selected === option.id;

            return (
              <Pressable
                key={option.id}
                disabled={
                  Boolean(feedback) ||
                  sending ||
                  timeRemaining <= 0
                }
                onPress={() => {
                  setSelected(option.id);
                  setError('');
                }}
                style={[
                  styles.option,
                  active && styles.optionActive,
                ]}
              >
                <View
                  style={[
                    styles.optionLetter,
                    active && styles.optionLetterActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionLetterText,
                      active && styles.optionLetterTextActive,
                    ]}
                  >
                    {String.fromCharCode(65 + index)}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.optionText,
                    active && styles.optionTextActive,
                  ]}
                >
                  {option.texto}
                </Text>
              </Pressable>
            );
          })}

          {/* VALIDACIÓN DE RESPUESTA OBLIGATORIA */}

          {selected == null &&
            !feedback &&
            timeRemaining > 0 && (
              <Text style={styles.validationMessage}>
                Debes seleccionar una respuesta antes de continuar.
              </Text>
            )}

          {/* RETROALIMENTACIÓN */}

          {feedback && (
            <View
              style={[
                styles.feedback,
                feedback.esCorrecta
                  ? styles.feedbackCorrect
                  : styles.feedbackWrong,
              ]}
            >
              <Text
                style={[
                  styles.feedbackTitle,
                  {
                    color: feedback.esCorrecta
                      ? palette.green
                      : palette.red,
                  },
                ]}
              >
                {feedback.esCorrecta
                  ? '¡Correcto!'
                  : 'Revisa esta respuesta'}
              </Text>

              {!!feedback.explicacion && (
                <Text style={styles.feedbackText}>
                  {feedback.explicacion}
                </Text>
              )}
            </View>
          )}

          {/* ERRORES */}

          {error ? (
            <Text style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          {/* BOTONES DE ACCIÓN */}

          {timeRemaining === 0 ? (
            <PrimaryButton
              title={
                sending
                  ? 'Finalizando evaluación...'
                  : error
                    ? 'Reintentar finalizar'
                    : 'Procesando resultado...'
              }
              onPress={finish}
              loading={sending}
              disabled={sending || !error}
              style={styles.action}
            />
          ) : !feedback ? (
            <PrimaryButton
              title="Confirmar respuesta"
              onPress={confirmAnswer}
              disabled={selected == null || sending}
              loading={sending}
              style={styles.action}
            />
          ) : questionIndex < questions.length - 1 ? (
            <PrimaryButton
              title="Siguiente pregunta"
              onPress={nextQuestion}
              disabled={sending}
              style={styles.action}
            />
          ) : (
            <PrimaryButton
              title="Finalizar y ver calificación"
              onPress={finish}
              loading={sending}
              disabled={sending}
              style={styles.action}
            />
          )}
        </Panel>

        <Text style={styles.securityNote}>
          Tus respuestas se guardan en VIRTU al confirmarlas.
          No podrás modificarlas después.
        </Text>
      </ScrollView>
    </Screen>
  );
}

// =====================================================
// 11. ESTILOS
// =====================================================

const styles = StyleSheet.create({
  content: {
    paddingBottom: 28,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },

  timerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },

  timerLabel: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '700',
  },

  timerValue: {
    color: palette.primary,
    fontSize: 17,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },

  timerUrgent: {
    color: palette.red,
  },

  questionCount: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },

  progressTrack: {
    height: 7,
    backgroundColor: palette.border,
    borderRadius: 20,
    overflow: 'hidden',
    marginTop: 11,
  },

  progressFill: {
    height: '100%',
    backgroundColor: palette.primary,
  },

  questionText: {
    color: palette.ink,
    fontSize: 20,
    lineHeight: 29,
    fontWeight: '800',
    marginTop: 23,
    marginBottom: 16,
  },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 13,
    padding: 13,
    marginBottom: 10,
    backgroundColor: palette.surface,
  },

  optionActive: {
    borderColor: palette.primary,
    backgroundColor: palette.primarySoft,
  },

  optionLetter: {
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: palette.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },

  optionLetterActive: {
    backgroundColor: palette.primary,
  },

  optionLetterText: {
    color: palette.muted,
    fontWeight: '900',
  },

  optionLetterTextActive: {
    color: palette.surface,
  },

  optionText: {
    flex: 1,
    color: palette.ink,
    fontSize: 16,
    lineHeight: 22,
  },

  optionTextActive: {
    color: palette.primaryDark,
    fontWeight: '700',
  },

  validationMessage: {
    color: '#B88632',
    marginTop: 5,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },

  feedback: {
    padding: 13,
    borderRadius: 12,
    marginTop: 7,
  },

  feedbackCorrect: {
    backgroundColor: palette.greenBg,
  },

  feedbackWrong: {
    backgroundColor: palette.redBg,
  },

  feedbackTitle: {
    fontSize: 16,
    fontWeight: '900',
  },

  feedbackText: {
    color: palette.ink,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 5,
  },

  action: {
    marginTop: 16,
  },

  errorText: {
    color: palette.red,
    marginTop: 12,
    fontSize: 14,
  },

  securityNote: {
    color: palette.muted,
    fontSize: 12,
    textAlign: 'center',
    marginHorizontal: 24,
    marginTop: 6,
    lineHeight: 18,
  },

  resultHero: {
    marginHorizontal: 18,
    marginTop: 22,
    marginBottom: 14,
    backgroundColor: palette.ink,
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
  },

  resultEmoji: {
    fontSize: 42,
  },

  resultTitle: {
    color: palette.surface,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 10,
    textAlign: 'center',
  },

  resultSubtitle: {
    color: palette.canvas,
    fontSize: 14,
    marginTop: 6,
    textAlign: 'center',
  },

  grade: {
    color: palette.surface,
    fontSize: 48,
    fontWeight: '900',
    marginTop: 15,
  },

  gradeLabel: {
    color: palette.border,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.3,
  },

  resultStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 6,
  },

  resultStat: {
    alignItems: 'center',
    flex: 1,
  },

  statNumber: {
    color: palette.ink,
    fontSize: 20,
    fontWeight: '900',
  },

  statLabel: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 4,
  },

  reviewQuestion: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 22,
  },

  reviewStatus: {
    fontSize: 13,
    fontWeight: '900',
    marginTop: 8,
  },

  reviewSolution: {
    color: palette.primaryDark,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 5,
  },
});
