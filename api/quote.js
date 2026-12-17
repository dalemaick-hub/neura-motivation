// Función serverless (Vercel) — las claves viven SOLO aquí, en el servidor.
// Proveedores: Groq principal (GROQ_API_KEY), OpenAI respaldo (OPENAI_API_KEY),
// y fallback local si ninguno está configurado o ambos fallan.
// La app llama a POST /api/quote { category, mood?, excluded? }
// y recibe { quote, category, source: 'ai' | 'fallback' }.

const CATEGORIES = {
  calma: 'calma y serenidad',
  ansiedad: 'ansiedad y mente acelerada',
  amor: 'amor propio',
  energia: 'energía y ganas de moverse',
  exito: 'constancia y éxito personal',
};

const FALLBACK = {
  calma: ['Respira, parce. No todo tiene que resolverse esta noche.'],
  ansiedad: ['Tu mente está cansada, no rota. Un paso y ya.'],
  amor: ['Háblate como le hablarías a alguien que quieres.'],
  energia: ['No necesitas perfección, necesitas arrancar.'],
  exito: ['Lo que haces cuando nadie mira también cuenta.'],
};

// Rate-limit básico por IP (en memoria, por instancia).
const hits = new Map();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;

function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_PER_WINDOW;
}

function fallbackQuote(category, excluded = []) {
  const list = FALLBACK[category] || FALLBACK.calma;
  const pool = list.filter((q) => !excluded.includes(q));
  return (pool.length ? pool : list)[Math.floor(Math.random() * (pool.length || list.length))];
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  if (rateLimited(ip)) {
    return res.status(429).json({ error: 'Demasiadas peticiones, espera un minuto' });
  }

  const body = typeof req.body === 'object' && req.body ? req.body : {};
  const category = Object.prototype.hasOwnProperty.call(CATEGORIES, body.category) ? body.category : 'calma';
  const mood = typeof body.mood === 'string' ? body.mood.slice(0, 60) : '';
  const excluded = Array.isArray(body.excluded)
    ? body.excluded.filter((q) => typeof q === 'string').slice(0, 15).map((q) => q.slice(0, 200))
    : [];

  const providers = [
    process.env.GROQ_API_KEY && {
      name: 'groq',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    },
    process.env.OPENAI_API_KEY && {
      name: 'openai',
      url: 'https://api.openai.com/v1/chat/completions',
      key: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    },
  ].filter(Boolean);

  if (!providers.length) {
    return res.status(200).json({ quote: fallbackQuote(category, excluded), category, source: 'fallback' });
  }

  const messages = [
    {
      role: 'system',
      content:
        'Eres Morgana, una amiga cálida y directa que escribe frases motivacionales breves en español. ' +
        'Nada de frases de robot ni de folleto: suena a persona real, cercana, con criterio. ' +
        'Responde SOLO con una frase corta, sin comillas ni explicación.',
    },
    {
      role: 'user',
      content:
        `Una frase sobre ${CATEGORIES[category]}${mood ? `, para alguien que se siente ${mood}` : ''}.` +
        (excluded.length ? ` Que no se parezca a estas: ${excluded.join(' | ')}` : ''),
    },
  ];

  for (const provider of providers) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10_000);
      const response = await fetch(provider.url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provider.key}` },
        body: JSON.stringify({ model: provider.model, temperature: 1, max_tokens: 70, messages }),
      }).finally(() => clearTimeout(timer));

      if (!response.ok) continue;
      const data = await response.json();
      const quote = String(data?.choices?.[0]?.message?.content || '')
        .replace(/^["“”']+|["“”']+$/g, '')
        .trim()
        .slice(0, 240);
      if (quote && !excluded.includes(quote)) {
        return res.status(200).json({ quote, category, source: 'ai', provider: provider.name });
      }
    } catch {
      // prueba el siguiente proveedor
    }
  }
  return res.status(200).json({ quote: fallbackQuote(category, excluded), category, source: 'fallback' });
}
