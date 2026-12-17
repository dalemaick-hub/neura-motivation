// Configuración de Expo. Solo variables públicas del cliente:
// la clave de OpenAI NUNCA va en la app; vive en el backend (api/quote.js).
import appJson from './app.json';

export default {
  expo: {
    ...appJson.expo,
  },
};
