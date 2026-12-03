import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HistoriaHomeScreen } from './screens/HistoriaHomeScreen';
import LessonDetailScreen from './screens/LessonDetailScreen';
import QuizScreen from './screens/QuizScreen';
import GlossaryScreen from './screens/GlossaryScreen';
import TimelineScreen from './screens/TimelineScreen';
import { palette } from './components/HistoriaUI';

const Stack = createNativeStackNavigator();

export default function HistoriaNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: palette.ink,
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: palette.canvas },
      }}
    >
      <Stack.Screen
        name="InicioHistoria"
        component={HistoriaHomeScreen}
        options={{ title: 'Historia Universal' }}
      />
      <Stack.Screen name="Leccion" component={LessonDetailScreen} options={{ title: 'Lección' }} />
      <Stack.Screen name="Cuestionario" component={QuizScreen} options={{ title: 'Evaluación' }} />
      <Stack.Screen
        name="Glosario"
        component={GlossaryScreen}
        options={{ title: 'Glosario histórico' }}
      />
      <Stack.Screen
        name="LineaTiempo"
        component={TimelineScreen}
        options={{ title: 'Línea de tiempo' }}
      />
    </Stack.Navigator>
  );
}
