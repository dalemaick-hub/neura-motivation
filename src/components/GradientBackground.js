import { LinearGradient } from 'expo-linear-gradient';
import { ImageBackground, StyleSheet, View } from 'react-native';

import { getCategory } from '../data/categories';

// Fondo con la ilustración de la categoría (o gradiente NEURA por defecto).
export default function GradientBackground({ children, categoryId }) {
  const category = categoryId ? getCategory(categoryId) : null;
  const content = (
    <>
      <View style={styles.overlay} />
      <View style={styles.inner}>{children}</View>
    </>
  );
  if (category?.image) {
    return (
      <ImageBackground source={category.image} style={styles.background} resizeMode="cover">
        {content}
      </ImageBackground>
    );
  }
  return (
    <LinearGradient
      colors={['#05030a', '#12081f', '#2e1450', '#7b4bff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.background}>
      <View style={styles.inner}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: '#05030a' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5,3,12,0.45)',
  },
  inner: { flex: 1, padding: 20, justifyContent: 'center' },
});
