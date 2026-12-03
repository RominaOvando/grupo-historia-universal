# Módulo Historia Universal

La implementación de Historia se encuentra aislada en esta carpeta. El módulo usa el slug `historia` y consume la API central configurada en `src/config/apiConfig.js`.

## Estructura

- `HistoriaNavigator.jsx`: navegación interna de Historia.
- `screens/`: login, inicio estudiante, lecciones, cuestionarios, glosario, línea de tiempo y panel docente.
- `services/historiaService.js`: consumo autenticado de endpoints de Historia.
- `services/sessionService.js`: almacenamiento de token y usuario.
- `components/HistoriaUI.jsx`: elementos visuales reutilizables del módulo.

## Alcance de API

Se implementan las rutas descritas en `docs/historia/PLAN_DE_TRABAJO_Y_PRUEBAS.md`. La API conserva la autoridad sobre la evaluación, la nota y el progreso del estudiante.

## Verificación

Desde la raíz del proyecto:

```bash
npm install
npm run web
```

Para exportar los bundles:

```bash
npx expo export --platform web
npx expo export --platform android
```

La exportación Android no equivale a un APK instalable. El repositorio incluye `eas.json` con el perfil `preview` para generar un APK. Después de iniciar sesión en Expo y vincular el proyecto con EAS, ejecutar:

```bash
npx eas-cli build:configure
npx eas-cli build --platform android --profile preview
```

EAS requiere una cuenta Expo y que el proyecto quede vinculado a esa cuenta. La compilación APK no se ha ejecutado desde este entorno.
