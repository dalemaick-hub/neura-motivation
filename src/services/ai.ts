// Servicio único de frases. La IA vive en el backend (api/quote.js);
// la app NUNCA lleva la clave de OpenAI. Sin backend o sin red,
// usa el banco local de frases.

import type { AIQuoteResult, CategoryId } from '../types';

const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 8000;

export const FALLBACK_QUOTES: Record<CategoryId, string[]> = {
  calma: [
    'Respira, parce. No todo tiene que resolverse esta noche.',
    'Baja el ruido un momento. Tu cabeza también merece descanso.',
    'La calma no llega sola, se practica de a poquitos.',
    'No todo necesita tu atención ahora mismo.',
    'Suelta los hombros. Ya cargaste suficiente por hoy.',
    'El silencio también es una respuesta válida.',
    'Ve despacio, que igual llegas.',
    'Tu paz vale más que tener la razón en todo.',
  ],
  ansiedad: [
    'Tu mente está cansada, no rota.',
    'No tienes que resolver tu vida entera hoy.',
    'Un pensamiento feo no es una sentencia, es solo un pensamiento.',
    'Estás haciendo lo que puedes con lo que tienes. Eso cuenta.',
    'Respira y nombra tres cosas que ves. Vuelve aquí, a este momento.',
    'La incertidumbre incomoda, pero no manda.',
    'No te castigues por sentir. Sentir no es fallar.',
    'Un paso chiquito también es salir del hueco.',
  ],
  amor: [
    'Háblate como le hablarías a alguien que quieres.',
    'Mereces el cariño que das sin pensarlo.',
    'Tu valor no baja cuando dudas de ti.',
    'Cuídate sin pedirte permiso.',
    'No tienes que ganarte el derecho a descansar.',
    'Eres suficiente hoy, no cuando "llegues".',
    'Quiérete en los días malos, que ahí es donde más falta hace.',
    'Deja de compararte con vidas que solo ves por fuera.',
  ],
  energia: [
    'No necesitas perfección, necesitas arrancar.',
    'Empieza pequeño. La fuerza llega en marcha.',
    'Un solo paso hoy ya es progreso, no lo minimices.',
    'Tu energía vuelve cuando recuerdas por qué empezaste.',
    'Muévete cinco minutos y mira cómo cambia el ánimo.',
    'El momento perfecto es un cuento. Este sirve.',
    'Hazlo cansado, hazlo con miedo, pero hazlo.',
    'Hoy no se trata de todo, se trata de algo.',
  ],
  exito: [
    'Lo que haces cuando nadie mira también cuenta.',
    'La constancia aburrida le gana al talento con prisa.',
    'Tu proceso no va lento, va a tu ritmo.',
    'Cada paso invisible está construyendo algo grande.',
    'No te compares con el capítulo veinte de otro.',
    'Disciplina es quererte a futuro, no castigarte hoy.',
    'Caerse no borra lo avanzado.',
    'Sigue, que lo tuyo se está cocinando aunque no se vea.',
  ],
};

export function getLocalQuote(
  categoryId: CategoryId = 'calma',
  excludedQuotes: string[] = []
): string {
  const list = FALLBACK_QUOTES[categoryId] ?? FALLBACK_QUOTES.calma;
  const candidates = list.filter((quote) => !excludedQuotes.includes(quote));
  const pool = candidates.length > 0 ? candidates : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

function sanitizeQuote(raw: unknown, categoryId: CategoryId, excluded: string[]): string {
  if (typeof raw !== 'string') return getLocalQuote(categoryId, excluded);
  const cleaned = raw.replace(/^["“”'«»]+|["“”'«»]+$/g, '').trim().slice(0, 240);
  if (!cleaned || excluded.includes(cleaned)) return getLocalQuote(categoryId, excluded);
  return cleaned;
}

export async function generateQuote(
  categoryId: CategoryId = 'calma',
  excludedQuotes: string[] = [],
  mood?: string
): Promise<AIQuoteResult> {
  if (!API_URL) {
    return { quote: getLocalQuote(categoryId, excludedQuotes), isLocalFallback: true, categoryId };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}/api/quote`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: categoryId, mood, excluded: excludedQuotes.slice(0, 15) }),
    });
    if (!response.ok) throw new Error(`Backend ${response.status}`);
    const data = (await response.json()) as { quote?: string; source?: string };
    return {
      quote: sanitizeQuote(data.quote, categoryId, excludedQuotes),
      isLocalFallback: data.source !== 'ai',
      categoryId,
    };
  } catch {
    return { quote: getLocalQuote(categoryId, excludedQuotes), isLocalFallback: true, categoryId };
  } finally {
    clearTimeout(timer);
  }
}

/** Compatibilidad: devuelve solo el texto de la frase. */
export async function generateQuoteText(
  categoryId: CategoryId = 'calma',
  excludedQuotes: string[] = []
): Promise<string> {
  return (await generateQuote(categoryId, excludedQuotes)).quote;
}
