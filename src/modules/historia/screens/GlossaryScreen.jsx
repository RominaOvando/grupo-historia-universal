import { useCallback, useEffect, useState } from 'react';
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

export default function GlossaryScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const search = useCallback(async (term = '') => {
    setLoading(true);
    setError('');
    setSelected(null);
    setTimeline(null);
    try {
      setItems(await buscarGlosario(term));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => search(query), 350);
    return () => clearTimeout(timeout);
  }, [query, search]);

  const openTimeline = async (item) => {
    setSelected(item);
    setTimeline(null);
    setTimelineLoading(true);
    setError('');
    try {
      setTimeline(await getLineaTiempo(item.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setTimelineLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Heading
          eyebrow="Diccionario de Historia"
          title="Glosario histórico"
          subtitle="Busca personajes, acontecimientos y conceptos para comprender mejor cada época."
        />
        <View style={styles.searchBox}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => search(query)}
            placeholder="Buscar: Bastilla, Robespierre..."
            placeholderTextColor="#94A3B8"
            returnKeyType="search"
            style={styles.input}
          />
          <PrimaryButton title="Buscar" onPress={() => search(query)} style={styles.searchButton} />
        </View>
        {error ? <ErrorState message={error} onRetry={() => search(query)} /> : null}
        {loading ? (
          <LoadingState message="Buscando términos históricos..." />
        ) : items.length === 0 ? (
          <EmptyState
            title="No encontramos coincidencias"
            message="Prueba con otro término o revisa la escritura de tu búsqueda."
          />
        ) : (
          items.map((item) => (
            <Panel key={item.id} style={styles.termCard}>
              <View style={styles.termHeader}>
                <View style={styles.termIcon}>
                  <Text style={styles.termIconText}>{item.esPersonaje ? '👤' : '🏛️'}</Text>
                </View>
                <View style={styles.termTitleWrap}>
                  <Text style={styles.termTitle}>
                    {item.datoHistorico || item.tematica || 'Término histórico'}
                  </Text>
                  <Text style={styles.termMeta}>
                    {item.tematica || 'Historia Universal'}
                    {item.fechaHistorica ? ` · ${item.fechaHistorica}` : ''}
                  </Text>
                </View>
              </View>
              <Text style={styles.definition}>{item.definicion}</Text>
              {!!item.lineaTiempo && (
                <Text style={styles.timelineHint}>En la historia: {item.lineaTiempo}</Text>
              )}
              <View style={styles.termActions}>
                <SmallAction title="Ver en línea de tiempo" onPress={() => openTimeline(item)} />
              </View>
            </Panel>
          ))
        )}
        {timelineLoading && <LoadingState message="Organizando acontecimientos cercanos..." />}
        {selected && timeline && (
          <Panel style={styles.timelinePanel}>
            <Text style={styles.timelineTitle}>Contexto cronológico</Text>
            <Text style={styles.timelineCurrent}>
              {timeline.eventoActual?.datoHistorico || selected.datoHistorico}
            </Text>
            <Text style={styles.timelineDate}>
              {timeline.eventoActual?.fechaHistorica || selected.fechaHistorica || ''}
            </Text>
            <Text style={styles.timelineSection}>ANTES</Text>
            {(timeline.anteriores ?? []).map((event) => (
              <Text key={event.id} style={styles.eventText}>
                ← {event.ordenCronologico} · {event.datoHistorico}
              </Text>
            ))}
            <Text style={styles.timelineSection}>DESPUÉS</Text>
            {(timeline.posteriores ?? []).map((event) => (
              <Text key={event.id} style={styles.eventText}>
                → {event.ordenCronologico} · {event.datoHistorico}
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
  searchBox: { marginHorizontal: 18, marginBottom: 15, flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    minWidth: 0,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    minHeight: 48,
    color: palette.ink,
    fontSize: 15,
  },
  searchButton: { minWidth: 88 },
  termCard: { padding: 15 },
  termHeader: { flexDirection: 'row', alignItems: 'center' },
  termIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: palette.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  termIconText: { fontSize: 22 },
  termTitleWrap: { flex: 1 },
  termTitle: { color: palette.ink, fontSize: 17, fontWeight: '900' },
  termMeta: { color: palette.muted, fontSize: 12, marginTop: 3 },
  definition: { color: palette.primaryDark, fontSize: 15, lineHeight: 23, marginTop: 13 },
  timelineHint: { color: palette.primaryDark, fontSize: 13, marginTop: 9, fontWeight: '700' },
  termActions: { marginTop: 13, alignItems: 'flex-start' },
  timelinePanel: { borderColor: palette.border, backgroundColor: palette.canvas },
  timelineTitle: { color: palette.primary, fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  timelineCurrent: { color: palette.ink, fontSize: 20, fontWeight: '900', marginTop: 8 },
  timelineDate: { color: palette.muted, fontSize: 13, marginTop: 3 },
  timelineSection: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 5,
  },
  eventText: { color: palette.ink, fontSize: 14, lineHeight: 22, paddingVertical: 3 },
});
