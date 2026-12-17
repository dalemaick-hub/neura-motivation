# Seguridad — NeuraMotivación

- Las claves de IA viven SOLO en el servidor (`api/quote.js`): Groq
  principal (`GROQ_API_KEY`, modelo `GROQ_MODEL`) y OpenAI de respaldo
  (`OPENAI_API_KEY`), como variables de entorno en Vercel. Nunca va en la app, ni con prefijo
  `EXPO_PUBLIC_`, ni en EAS Secrets: todo lo que entra en el binario
  se puede extraer.
- La app llama a `EXPO_PUBLIC_API_URL/api/quote`; el backend valida la
  categoría, limita peticiones por IP y tiene fallback local.
- Supabase: en el cliente solo va la anon key pública
  (`EXPO_PUBLIC_SUPABASE_ANON_KEY`), segura con Row Level Security activa.
  La service key nunca va en la app.
- Sin variables de Supabase la app no crashea: funciona como invitado.
- `.env` está en `.gitignore`; no subas claves reales al repositorio.
