import { Share } from 'react-native';

import { getCategoryName } from '../data/categories';

export async function shareQuote(quote, categoryId) {
  const message = `“${quote}”\n\n— NeuraMotivación · ${getCategoryName(categoryId)}`;
  try {
    await Share.share({ message, title: 'NeuraMotivación' });
    return true;
  } catch {
    return false;
  }
}
