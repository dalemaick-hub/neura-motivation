import AsyncStorage from '@react-native-async-storage/async-storage';

import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { disableNotifications } from './notifications';

const LOCAL_KEYS = [
  'favorites',
  'dailyQuote',
  'dailyQuoteHistory',
  'selectedCategory',
  'notificationsEnabled',
];

export async function getCurrentUser() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function signOut() {
  if (isSupabaseConfigured && supabase) await supabase.auth.signOut();
}

// Borra los datos locales y, si hay cuenta, intenta borrarla en Supabase.
// Nota: supabase.auth.admin.deleteUser requiere service key (solo servidor);
// desde la app se usa la RPC opcional `delete_my_account` si el proyecto la
// tiene creada (ver README). Si no existe, se cierra sesión y se informa.
export async function deleteAccountAndData() {
  await disableNotifications().catch(() => {});
  await AsyncStorage.multiRemove(LOCAL_KEYS);

  if (!isSupabaseConfigured || !supabase) {
    return { accountDeleted: false, reason: 'sin-cuenta' };
  }
  const user = await getCurrentUser();
  if (!user) return { accountDeleted: false, reason: 'sin-cuenta' };

  const { error } = await supabase.rpc('delete_my_account');
  await supabase.auth.signOut();
  if (error) {
    return { accountDeleted: false, reason: 'rpc-no-configurada' };
  }
  return { accountDeleted: true };
}
