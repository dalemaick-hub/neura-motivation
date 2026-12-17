import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { getLocalQuote } from './ai';
import { getDailyQuoteHistory } from './dailyQuote';
import { getSelectedCategory } from './preferences';

const ENABLED_KEY = 'notificationsEnabled';
const DAYS = 7;
const HOUR = 9;

async function loadNotifications() {
  try {
    return require('expo-notifications');
  } catch {
    return null;
  }
}

async function ensureChannel(Notifications) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('frase-diaria', {
      name: 'Frase diaria',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 120],
      lightColor: '#7b4bff',
    });
  }
}

function triggerDate(daysFromToday) {
  const date = new Date();
  date.setHours(HOUR, 0, 0, 0);
  date.setDate(date.getDate() + daysFromToday);
  return date;
}

// Programa la ventana rodante de 7 días con frases locales
// (sin gastar llamadas de IA) y deja constancia de que está activo.
async function scheduleWindow(Notifications) {
  await ensureChannel(Notifications);
  await Notifications.cancelAllScheduledNotificationsAsync();

  const categoryId = await getSelectedCategory();
  const history = await getDailyQuoteHistory();
  const used = history.map((item) => item.text).slice(0, 15);

  for (let i = 1; i <= DAYS; i += 1) {
    const quote = getLocalQuote(categoryId, used);
    used.push(quote);
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Tu frase de hoy', body: quote, data: { categoryId } },
      trigger: {
        type: 'date',
        date: triggerDate(i),
        channelId: Platform.OS === 'android' ? 'frase-diaria' : undefined,
      },
    });
  }
  await AsyncStorage.setItem(ENABLED_KEY, '1');
}

export async function setupNotifications() {
  const Notifications = await loadNotifications();
  if (!Notifications) return { status: 'unavailable' };

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return { status: 'denied' };

  await scheduleWindow(Notifications);
  return { status: 'enabled' };
}

export async function disableNotifications() {
  const Notifications = await loadNotifications();
  await AsyncStorage.removeItem(ENABLED_KEY);
  if (Notifications) await Notifications.cancelAllScheduledNotificationsAsync();
  return { status: 'disabled' };
}

export async function areNotificationsEnabled() {
  return (await AsyncStorage.getItem(ENABLED_KEY)) === '1';
}

// Al abrir la app: si el usuario ya activó el recordatorio y el permiso
// sigue concedido, se renueva la ventana de 7 días sin pedir permiso otra vez.
export async function refreshNotificationsIfEnabled() {
  if (!(await areNotificationsEnabled())) return;
  const Notifications = await loadNotifications();
  if (!Notifications) return;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;
  await scheduleWindow(Notifications);
}
