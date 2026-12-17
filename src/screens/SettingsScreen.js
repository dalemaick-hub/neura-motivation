import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import GradientBackground from '../components/GradientBackground';
import QuoteCard from '../components/QuoteCard';
import { deleteAccountAndData, getCurrentUser, signOut } from '../services/account';
import { getOrCreateTodaysQuote } from '../services/dailyQuote';
import {
  areNotificationsEnabled,
  disableNotifications,
  setupNotifications,
} from '../services/notifications';
import { getSelectedCategory } from '../services/preferences';

export default function SettingsScreen() {
  const [dailyQuote, setDailyQuote] = useState(null);
  const [categoryId, setCategoryId] = useState('calma');
  const [notificationsOn, setNotificationsOn] = useState(false);
  const [user, setUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    (async () => {
      const category = await getSelectedCategory();
      const [quote, enabled, currentUser] = await Promise.all([
        getOrCreateTodaysQuote(category),
        areNotificationsEnabled(),
        getCurrentUser(),
      ]);
      if (isMounted) {
        setCategoryId(category);
        setDailyQuote(quote);
        setNotificationsOn(enabled);
        setUser(currentUser);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleReminder = async () => {
    if (notificationsOn) {
      await disableNotifications();
      setNotificationsOn(false);
      Alert.alert('Recordatorio apagado', 'Ya no te llegará la frase de las 9:00.');
      return;
    }
    const result = await setupNotifications();
    if (result.status === 'enabled') {
      setNotificationsOn(true);
      Alert.alert('Recordatorio activo', 'Cada mañana a las 9:00 te llega tu frase.');
    } else if (result.status === 'unavailable') {
      Alert.alert('No disponible', 'Las notificaciones no están disponibles en este dispositivo.');
    } else {
      Alert.alert('Permiso no concedido', 'Activa las notificaciones desde los ajustes del sistema.');
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Borrar cuenta y datos',
      'Se borran tus favoritos, tu frase del día y tus ajustes de este dispositivo' +
        (user ? ', y se solicita el borrado de tu cuenta.' : '.'),
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar todo',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteAccountAndData();
            setUser(null);
            setNotificationsOn(false);
            Alert.alert(
              'Datos borrados',
              result.accountDeleted
                ? 'Tu cuenta y tus datos fueron borrados.'
                : 'Tus datos locales fueron borrados.' +
                    (user
                      ? ' Para completar el borrado de la cuenta en el servidor, escríbenos desde el correo de tu cuenta (ver política de privacidad).'
                      : '')
            );
          },
        },
      ]
    );
  };

  return (
    <GradientBackground categoryId={categoryId}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>Ajustes</Text>
        <Text style={styles.title}>A tu manera</Text>
        <Text style={styles.subtitle}>
          Tus frases y favoritos viven en tu teléfono. Sin cuenta también funciona todo.
        </Text>

        <View style={styles.group}>
          <Pressable style={styles.item} onPress={handleReminder}>
            <Text style={styles.itemTitle}>
              {notificationsOn ? 'Apagar recordatorio diario' : 'Activar recordatorio diario'}
            </Text>
            <Text style={styles.itemText}>
              {notificationsOn
                ? 'Activo: tu frase llega a las 9:00 y se renueva sola al abrir la app.'
                : 'Una frase cada mañana a las 9:00, sin spam.'}
            </Text>
          </Pressable>

          {user ? (
            <>
              <View style={styles.item}>
                <Text style={styles.itemTitle}>Tu cuenta</Text>
                <Text style={styles.itemText}>{user.email}</Text>
              </View>
              <Pressable
                style={styles.item}
                onPress={async () => {
                  await signOut();
                  setUser(null);
                }}>
                <Text style={styles.itemTitle}>Cerrar sesión</Text>
                <Text style={styles.itemText}>Seguirás usando la app como invitado.</Text>
              </Pressable>
            </>
          ) : (
            <Pressable style={styles.item} onPress={() => router.push('/login')}>
              <Text style={styles.itemTitle}>Iniciar sesión (opcional)</Text>
              <Text style={styles.itemText}>
                Solo si quieres identificarte. Tus datos se quedan en tu dispositivo.
              </Text>
            </Pressable>
          )}

          <Pressable style={[styles.item, styles.danger]} onPress={handleDelete}>
            <Text style={styles.itemTitle}>Borrar cuenta y datos</Text>
            <Text style={styles.itemText}>Elimina tus datos locales y tu cuenta si tienes una.</Text>
          </Pressable>
        </View>

        {dailyQuote ? (
          <View style={styles.preview}>
            <Text style={styles.previewLabel}>Tu frase de hoy</Text>
            <QuoteCard text={dailyQuote.text} categoryLabel={dailyQuote.categoryId} />
          </View>
        ) : null}
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  eyebrow: { color: '#d3b9ff', fontSize: 13, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 8 },
  title: { color: '#fff', fontSize: 30, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.74)', fontSize: 16, lineHeight: 24, marginTop: 10, marginBottom: 24 },
  group: { gap: 14 },
  item: { backgroundColor: 'rgba(255,255,255,0.08)', padding: 18, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  danger: { borderColor: 'rgba(255,120,120,0.35)' },
  itemTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  itemText: { color: 'rgba(255,255,255,0.7)', fontSize: 15, lineHeight: 22 },
  preview: { marginTop: 24 },
  previewLabel: { color: '#d3b9ff', fontSize: 13, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 10 },
});
