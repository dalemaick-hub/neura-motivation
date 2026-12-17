import { useEffect } from 'react';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { refreshNotificationsIfEnabled } from '@/src/services/notifications';

export const unstable_settings = {
  anchor: '(tabs)',
};

// Login opcional: la app funciona como invitado desde el primer uso.
// La cuenta solo sirve para identificarte; tus datos viven en el dispositivo.
export default function RootLayout() {
  useEffect(() => {
    // Ventana rodante de notificaciones: si están activas, se reprograman
    // al abrir la app para que nunca se acaben a los 7 días.
    refreshNotificationsIfEnabled().catch(() => {});
  }, []);

  return (
    <ThemeProvider value={DarkTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen
          name="favorites"
          options={{ title: 'Favoritos', headerTransparent: true, headerTintColor: '#fff' }}
        />
        <Stack.Screen
          name="settings"
          options={{ title: 'Ajustes', headerTransparent: true, headerTintColor: '#fff' }}
        />
      </Stack>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
