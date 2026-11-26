import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { buscarGlosario, getLineaTiempo } from '../services/historiaService';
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

export default function TimelineScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    buscarGlosario('')
      .then((data) => {
        if (active) {
          setEvents(
            data
              .filter((item) => item.ordenCronologico != null)
              .sort((a, b) => a.ordenCronologico - b.ordenCronologico),
          );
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
  }, []);

  const selectEvent = async (id) => {
    setSelectedId(id);
    setError('');
    setTimeline(null);
    setLoading(true);
    try {
      setTimeline(await getLineaTiempo(id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !events.length) return <LoadingState message="Cargando acontecimientos..." />;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Heading
          eyebrow="Historia en orden"
          title="Línea de tiempo"
          subtitle="Selecciona un acontecimiento para conocer qué sucedió antes y después."
        />
        {error ? <ErrorState message={error} /> : null}
        {events.length === 0 ? (
          <EmptyState
            title="No hay acontecimientos disponibles"
            message="El glosario todavía no contiene eventos cronológicos."
          />
        ) : (
          <View style={styles.eventList}>
            {events.map((event, index) => (
              <View key={event.id} style={styles.eventItem}>
                <View style={styles.timelineRail}>
                  <View style={[styles.dot, selectedId === event.id && styles.dotActive]} />
                  {index < events.length - 1 && <View style={styles.rail} />}
                </View>
                <View style={styles.eventContent}>
                  <Text style={styles.year}>{event.ordenCronologico}</Text>
                  <Text style={styles.eventName}>{event.datoHistorico || event.tematica}</Text>
                  <Text style={styles.eventDescription} numberOfLines={2}>
                    {event.definicion}
                  </Text>
                  <PrimaryButton
                    title={
                      selectedId === event.id ? 'Acontecimiento seleccionado' : 'Explorar contexto'
                    }
                    secondary
                    disabled={selectedId === event.id}
                    onPress={() => selectEvent(event.id)}
                    style={styles.eventButton}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
        {loading && events.length > 0 ? (
          <LoadingState message="Consultando eventos relacionados..." />
        ) : null}
        {timeline && (
          <Panel style={styles.contextPanel}>
            <Text style={styles.contextTitle}>CONTEXTO DEL ACONTECIMIENTO</Text>
            <Text style={styles.currentEvent}>{timeline.eventoActual?.datoHistorico}</Text>
            <Text style={styles.currentDate}>{timeline.eventoActual?.fechaHistorica}</Text>
            <Text style={styles.contextLabel}>Acontecimientos anteriores</Text>
            {(timeline.anteriores ?? []).map((item) => (
              <Text key={item.id} style={styles.contextEvent}>
                ← {item.ordenCronologico} · {item.datoHistorico}
              </Text>
            ))}
            <Text style={styles.contextLabel}>Acontecimientos posteriores</Text>
            {(timeline.posteriores ?? []).map((item) => (
              <Text key={item.id} style={styles.contextEvent}>
                → {item.ordenCronologico} · {item.datoHistorico}
              </Text>
            ))}
          </Panel>
        )}
        <PrimaryButton title="Volver a Historia" secondary onPress={() => navigation.goBack()} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 28 },
  eventList: { paddingHorizontal: 20 },
  eventItem: { flexDirection: 'row', minHeight: 122 },
  timelineRail: { width: 25, alignItems: 'center' },
  dot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: palette.accent,
    borderWidth: 3,
    borderColor: palette.border,
    marginTop: 4,
  },
  dotActive: { backgroundColor: palette.primary, borderColor: palette.border },
  rail: { flex: 1, width: 2, backgroundColor: palette.border, marginTop: 4 },
  eventContent: {
    flex: 1,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 15,
    padding: 13,
    marginBottom: 12,
    marginLeft: 8,
  },
  year: { color: palette.primary, fontSize: 12, fontWeight: '900' },
  eventName: { color: palette.ink, fontSize: 16, fontWeight: '900', marginTop: 4 },
  eventDescription: { color: palette.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  eventButton: { alignSelf: 'flex-start', marginTop: 10, minHeight: 38 },
  contextPanel: { backgroundColor: palette.canvas, borderColor: palette.border },
  contextTitle: { color: palette.primary, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  currentEvent: { color: palette.ink, fontSize: 20, fontWeight: '900', marginTop: 8 },
  currentDate: { color: palette.muted, fontSize: 13, marginTop: 4 },
  contextLabel: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '900',
    marginTop: 16,
    marginBottom: 5,
  },
  contextEvent: { color: palette.ink, fontSize: 14, lineHeight: 22 },
});
