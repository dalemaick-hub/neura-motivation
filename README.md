# 🧠 NeuraMotivación

App móvil de motivación con IA: una frase honesta cada día según cómo te
sientes —Calma, Ansiedad, Amor propio, Energía o Éxito—, favoritos,
compartir y recordatorio diario a las 9:00. Funciona **sin cuenta**;
el inicio de sesión es opcional y tus datos viven en tu teléfono.

Expo 54 · React Native 0.81 · TypeScript · Supabase (opcional) · Groq/OpenAI vía backend propio

## Cómo funciona la IA (sin exponer la clave)

Las claves de IA **nunca van en la app**. La app llama a tu backend, que usa Groq como principal y OpenAI como respaldo:

```
App ──POST /api/quote { category }──▶ api/quote.js (Vercel) ──▶ Groq (principal) / OpenAI (respaldo)
```

Sin backend configurado, la app usa su banco local de frases.

## Desarrollo

```bash
npm install
cp .env.example .env   # completa las variables públicas
npm start              # Expo Go / development build
npm run lint
npm run typecheck
```

Variables del cliente (`.env`, públicas):

| Variable | Para qué |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL de tu backend de frases (sin barra final) |
| `EXPO_PUBLIC_SUPABASE_URL` | Proyecto Supabase (opcional) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Anon key pública (opcional, con RLS activa) |

Variables **solo del servidor** (Vercel): `GROQ_API_KEY` (principal, `GROQ_MODEL` opcional) y `OPENAI_API_KEY` (respaldo, `OPENAI_MODEL` opcional). Con ninguna de las dos, el backend devuelve frases locales.

## Desplegar el backend de frases

1. Importa este repo en Vercel (detecta `api/quote.js` como función).
2. En Vercel > Settings > Environment Variables añade `GROQ_API_KEY` y, si quieres respaldo, `OPENAI_API_KEY`.
3. Pon la URL resultante en `EXPO_PUBLIC_API_URL` (`.env` y `eas.json`).

## Publicar en tiendas (ruta)

1. **EAS**: `npm i -g eas-cli`, `eas login`, `eas init` (vincula el proyecto
   y crea `extra.eas.projectId`), revisa `eas.json` y pon tu
   `EXPO_PUBLIC_API_URL` real en los perfiles.
2. **Identificadores ya fijados**: `com.dalemaick.neuramotivacion`
   (iOS y Android). No se pueden cambiar tras publicar.
3. **Probar en dispositivo real**: `eas build --profile preview`
   (APK Android) o `--profile development`. Expo Go no basta para
   notificaciones.
4. **Cuentas de tienda**: Google Play Console (~25 USD, pago único) y
   Apple Developer (~99 USD/año). Google exige a cuentas personales
   nuevas una prueba cerrada con 12 testers durante 14 días.
5. **Antes de enviar**: publica `PRIVACY.md` en una URL pública y pégala
   en ambas fichas; prepara capturas, descripción, clasificación por edad
   y los formularios de datos (Google Data Safety / Apple Privacy Labels).
   El borrado de cuenta ya está dentro de la app (Ajustes).
6. **Builds de producción**: `eas build --platform android --profile production`
   y `eas submit`; iOS igual, primero TestFlight.

### Borrado de cuenta en Supabase (opcional pero recomendado)

La app llama a la RPC `delete_my_account`. Créala en tu proyecto Supabase
(SQL Editor) para que el borrado sea completo desde la app:

```sql
create or replace function public.delete_my_account()
returns void language sql security definer set search_path = public as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
```

## Estructura

```
app/            Rutas Expo Router (tabs, login opcional, favoritos, ajustes)
api/quote.js    Backend serverless de frases (claves Groq/OpenAI solo aquí)
src/screens/    Pantallas
src/services/   ai (backend+fallback), dailyQuote, favorites, notifications, account, share
src/data/       Categorías con su ilustración
assets/images/  Icono, adaptive icon, splash, notificaciones y fondos por categoría
assets/branding/ SVG fuente del logo
PRIVACY.md      Política de privacidad lista para publicar
```
