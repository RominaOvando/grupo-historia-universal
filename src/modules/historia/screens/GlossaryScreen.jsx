import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { buscarGlosario, getLineaTiempo } from '../services/historiaService';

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

// Convierte valores del Backend en texto seguro para React.
function mostrarTexto(valor, alternativa = '') {
  if (typeof valor === 'string' || typeof valor === 'number') {
    return String(valor);
  }

  return alternativa;
}

// Obtiene una lista válida de resultados.
function obtenerResultados(datos) {
  if (Array.isArray(datos)) {
    return datos;
  }

  if (Array.isArray(datos?.glosarios)) {
    return datos.glosarios;
  }

  if (Array.isArray(datos?.items)) {
    return datos.items;
  }

  return [];
}

export default function GlossaryScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineError, setTimelineError] = useState('');

  // Identifica las consultas más recientes.
  const searchRequest = useRef(0);
  const timelineRequest = useRef(0);

  // Consulta los términos históricos en la API.
  const search = useCallback(async (term = '') => {
    const requestId = ++searchRequest.current;

    setLoading(true);
    setError('');
    setSelected(null);
    setTimeline(null);
    setTimelineError('');
    setTimelineLoading(false);

    // Invalida consultas cronológicas anteriores.
    timelineRequest.current += 1;

    try {
      const resultado = await buscarGlosario(term.trim());

      // No mostrar resultados de búsquedas antiguas.
      if (requestId !== searchRequest.current) {
        return;
      }

      setItems(obtenerResultados(resultado));
    } catch (err) {
      if (requestId !== searchRequest.current) {
        return;
      }

      setItems([]);
      setError(err.message || 'No se pudo consultar el glosario.');
    } finally {
      if (requestId === searchRequest.current) {
        setLoading(false);
      }
    }
  }, []);

  // Búsqueda automática con una pausa de 400 ms.
  useEffect(() => {
    const timeout = setTimeout(() => {
      search(query);
    }, 400);

    return () => {
      clearTimeout(timeout);
      searchRequest.current += 1;
    };
  }, [query, search]);

  // Limpia el texto y vuelve a mostrar el glosario.
  const limpiarBusqueda = () => {
    setQuery('');
    setSelected(null);
    setTimeline(null);
    setTimelineError('');
  };

  // Abre el contexto cronológico de un término.
  const openTimeline = async (item) => {
    if (item?.id === undefined || item?.id === null) {
      setTimelineError('Este término no tiene un identificador válido.');
      return;
    }

    const requestId = ++timelineRequest.current;

    setSelected(item);
    setTimeline(null);
    setTimelineError('');
    setTimelineLoading(true);

    try {
      const resultado = await getLineaTiempo(item.id);

      if (requestId !== timelineRequest.current) {
        return;
      }

      setTimeline(resultado);
    } catch (err) {
      if (requestId !== timelineRequest.current) {
        return;
      }

      setTimelineError(err.message || 'No se pudo consultar el contexto cronológico.');
    } finally {
      if (requestId === timelineRequest.current) {
        setTimelineLoading(false);
      }
    }
  };

  // Cierra la información cronológica.
  const cerrarTimeline = () => {
    timelineRequest.current += 1;

    setSelected(null);
    setTimeline(null);
    setTimelineError('');
    setTimelineLoading(false);
  };

  const cantidadResultados = items.length;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Heading
          eyebrow="DICCIONARIO DE HISTORIA"
          title="Glosario histórico"
          subtitle="Descubre personajes, acontecimientos y conceptos que marcaron la Historia Universal."
        />

        {/* BUSCADOR */}
        <Panel style={styles.searchPanel}>
          <Text style={styles.searchTitle}>🔎 Explora la historia</Text>

          <Text style={styles.searchDescription}>
            Escribe el nombre de un personaje, un acontecimiento o un concepto histórico.
          </Text>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Ej.: Bastilla, Robespierre..."
            placeholderTextColor="#94A3B8"
            returnKeyType="search"
            onSubmitEditing={() => search(query)}
            autoCorrect={false}
            accessibilityLabel="Buscar términos históricos"
            style={styles.input}
          />

          <View style={styles.searchActions}>
            <PrimaryButton
              title="Buscar"
              onPress={() => search(query)}
              style={styles.searchButton}
            />

            <PrimaryButton
              title="Limpiar"
              secondary
              onPress={limpiarBusqueda}
              disabled={!query}
              style={styles.clearButton}
            />
          </View>

          <Text style={styles.searchHint}>💡 Los resultados se actualizan mientras escribes.</Text>
        </Panel>

        {/* ENCABEZADO DE RESULTADOS */}
        <View style={styles.resultsHeader}>
          <Text style={styles.sectionLabel}>TÉRMINOS HISTÓRICOS</Text>

          {!loading && !error && (
            <View style={styles.counter}>
              <Text style={styles.counterText}>
                {cantidadResultados} {cantidadResultados === 1 ? 'resultado' : 'resultados'}
              </Text>
            </View>
          )}
        </View>

        {/* ESTADO DE ERROR */}
        {error ? <ErrorState message={error} onRetry={() => search(query)} /> : null}

        {/* ESTADO DE CARGA */}
        {loading ? <LoadingState message="Buscando términos históricos..." /> : null}

        {/* SIN RESULTADOS */}
        {!loading && !error && items.length === 0 && (
          <EmptyState
            title={query.trim() ? 'No encontramos coincidencias' : 'No hay términos disponibles'}
            message={
              query.trim()
                ? 'Prueba con otra palabra o revisa la escritura.'
                : 'Todavía no hay términos históricos para mostrar.'
            }
          />
        )}

        {/* LISTA DE TÉRMINOS */}
        {!loading &&
          !error &&
          items.map((item, index) => {
            const titulo = mostrarTexto(
              item.datoHistorico,
              mostrarTexto(item.tematica, 'Término histórico'),
            );

            const tematica = mostrarTexto(item.tematica, 'Historia Universal');

            const fecha = mostrarTexto(item.fechaHistorica);

            const definicion = mostrarTexto(
              item.definicion,
              'Este término no tiene una definición disponible.',
            );

            const lineaTiempo = mostrarTexto(item.lineaTiempo);

            const esSeleccionado = selected?.id === item.id;

            return (
              <Panel
                key={String(item.id ?? index)}
                style={[styles.termCard, esSeleccionado && styles.selectedCard]}
              >
                <View style={styles.termHeader}>
                  <View style={styles.termIcon}>
                    <Text style={styles.termIconText}>{item.esPersonaje ? '👤' : '🏛️'}</Text>
                  </View>

                  <View style={styles.termTitleWrap}>
                    <Text style={styles.termTitle}>{titulo}</Text>

                    <Text style={styles.termMeta}>{tematica}</Text>
                  </View>
                </View>

                {/* FECHA HISTÓRICA */}
                {Boolean(fecha) && (
                  <View style={styles.dateBadge}>
                    <Text style={styles.dateText}>📅 {fecha}</Text>
                  </View>
                )}

                {/* DEFINICIÓN */}
                <Text style={styles.definitionLabel}>DEFINICIÓN HISTÓRICA</Text>

                <Text style={styles.definition}>{definicion}</Text>

                {/* INFORMACIÓN CRONOLÓGICA */}
                {Boolean(lineaTiempo) && (
                  <View style={styles.timelineHintBox}>
                    <Text style={styles.timelineHint}>🕰️ {lineaTiempo}</Text>
                  </View>
                )}

                {/* ACCIÓN */}
                <View style={styles.termActions}>
                  <SmallAction
                    title={
                      esSeleccionado
                        ? 'Actualizar contexto cronológico'
                        : 'Ver contexto cronológico →'
                    }
                    onPress={() => openTimeline(item)}
                  />
                </View>
              </Panel>
            );
          })}

        {/* CARGANDO LÍNEA DE TIEMPO */}
        {timelineLoading && <LoadingState message="Consultando acontecimientos históricos..." />}

        {/* ERROR DE LÍNEA DE TIEMPO */}
        {timelineError && (
          <ErrorState
            message={timelineError}
            onRetry={selected ? () => openTimeline(selected) : undefined}
          />
        )}

        {/* PANEL CRONOLÓGICO */}
        {selected && timeline && (
          <Panel style={styles.timelinePanel}>
            <View style={styles.timelineHeader}>
              <Text style={styles.timelineTitle}>🕰️ CONTEXTO CRONOLÓGICO</Text>
            </View>

            <Text style={styles.timelineSubtitle}>Acontecimiento seleccionado</Text>

            <Text style={styles.timelineCurrent}>
              {mostrarTexto(
                timeline.eventoActual?.datoHistorico,
                mostrarTexto(selected.datoHistorico, 'Acontecimiento histórico'),
              )}
            </Text>

            <Text style={styles.timelineDate}>
              {mostrarTexto(
                timeline.eventoActual?.fechaHistorica,
                mostrarTexto(selected.fechaHistorica),
              )}
            </Text>

            {/* ANTERIORES */}
            <Text style={styles.timelineSection}>← ACONTECIMIENTOS ANTERIORES</Text>

            {Array.isArray(timeline.anteriores) && timeline.anteriores.length > 0 ? (
              timeline.anteriores.map((evento, index) => (
                <View key={String(evento.id ?? index)} style={styles.eventCard}>
                  <Text style={styles.eventText}>
                    {mostrarTexto(evento.datoHistorico, 'Acontecimiento histórico')}
                  </Text>

                  <Text style={styles.eventDate}>{mostrarTexto(evento.fechaHistorica)}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.noEvents}>No hay acontecimientos anteriores registrados.</Text>
            )}

            {/* POSTERIORES */}
            <Text style={styles.timelineSection}>ACONTECIMIENTOS POSTERIORES →</Text>

            {Array.isArray(timeline.posteriores) && timeline.posteriores.length > 0 ? (
              timeline.posteriores.map((evento, index) => (
                <View key={String(evento.id ?? index)} style={styles.eventCard}>
                  <Text style={styles.eventText}>
                    {mostrarTexto(evento.datoHistorico, 'Acontecimiento histórico')}
                  </Text>

                  <Text style={styles.eventDate}>{mostrarTexto(evento.fechaHistorica)}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.noEvents}>No hay acontecimientos posteriores registrados.</Text>
            )}

            <PrimaryButton
              title="Cerrar contexto cronológico"
              secondary
              onPress={cerrarTimeline}
              style={styles.closeButton}
            />
          </Panel>
        )}

        {/* VOLVER */}
        <View style={styles.footer}>
          <PrimaryButton
            title="← Volver a Historia"
            secondary
            onPress={() => navigation.goBack()}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 32,
  },

  searchPanel: {
    padding: 18,
  },

  searchTitle: {
    color: palette.ink,
    fontSize: 19,
    fontWeight: '900',
    marginBottom: 8,
  },

  searchDescription: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 15,
  },

  input: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
    color: palette.ink,
    fontSize: 15,
  },

  searchActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },

  searchButton: {
    flex: 1,
  },

  clearButton: {
    flex: 1,
  },

  searchHint: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 12,
    lineHeight: 18,
  },

  resultsHeader: {
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },

  sectionLabel: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },

  counter: {
    backgroundColor: palette.primarySoft,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },

  counterText: {
    color: palette.primaryDark,
    fontSize: 12,
    fontWeight: '800',
  },

  termCard: {
    padding: 18,
  },

  selectedCard: {
    borderColor: palette.primary,
    borderWidth: 2,
  },

  termHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  termIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: palette.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  termIconText: {
    fontSize: 24,
  },

  termTitleWrap: {
    flex: 1,
  },

  termTitle: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: '900',
  },

  termMeta: {
    color: palette.muted,
    fontSize: 13,
    marginTop: 4,
  },

  dateBadge: {
    alignSelf: 'flex-start',
    backgroundColor: palette.greenBg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    marginTop: 15,
  },

  dateText: {
    color: palette.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },

  definitionLabel: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 17,
    marginBottom: 8,
  },

  definition: {
    color: palette.primaryDark,
    fontSize: 15,
    lineHeight: 24,
  },

  timelineHintBox: {
    backgroundColor: palette.canvas,
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },

  timelineHint: {
    color: palette.primaryDark,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },

  termActions: {
    marginTop: 17,
    alignItems: 'flex-start',
  },

  timelinePanel: {
    backgroundColor: palette.surface,
    borderColor: palette.primary,
    padding: 18,
  },

  timelineHeader: {
    marginBottom: 14,
  },

  timelineTitle: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },

  timelineSubtitle: {
    color: palette.muted,
    fontSize: 13,
    marginBottom: 6,
  },

  timelineCurrent: {
    color: palette.ink,
    fontSize: 20,
    fontWeight: '900',
  },

  timelineDate: {
    color: palette.muted,
    fontSize: 13,
    marginTop: 5,
  },

  timelineSection: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginTop: 22,
    marginBottom: 10,
  },

  eventCard: {
    backgroundColor: palette.canvas,
    borderRadius: 12,
    padding: 13,
    marginBottom: 8,
  },

  eventText: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 22,
  },

  eventDate: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 5,
  },

  noEvents: {
    color: palette.muted,
    fontSize: 13,
    fontStyle: 'italic',
    marginBottom: 8,
  },

  closeButton: {
    marginTop: 20,
  },

  footer: {
    marginHorizontal: 18,
    marginTop: 18,
  },
});
