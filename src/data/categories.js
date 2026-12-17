export const categories = [
  {
    id: 'calma',
    name: 'Calma',
    description: 'Para bajar el ruido y respirar',
    colors: ['#0d2b3e', '#155e75'],
    image: require('../../assets/images/categories/calma.png'),
  },
  {
    id: 'ansiedad',
    name: 'Ansiedad',
    description: 'Cuando la mente va demasiado rápido',
    colors: ['#1e1b4b', '#5b21b6'],
    image: require('../../assets/images/categories/ansiedad.png'),
  },
  {
    id: 'amor',
    name: 'Amor propio',
    description: 'Para hablarte bonito otra vez',
    colors: ['#3b0a2a', '#9d174d'],
    image: require('../../assets/images/categories/amor.png'),
  },
  {
    id: 'energia',
    name: 'Energía',
    description: 'Un empujón para arrancar el día',
    colors: ['#3a2403', '#b45309'],
    image: require('../../assets/images/categories/energia.png'),
  },
  {
    id: 'exito',
    name: 'Éxito',
    description: 'Constancia sin castigarte',
    colors: ['#052e22', '#047857'],
    image: require('../../assets/images/categories/exito.png'),
  },
];

export function getCategory(categoryId) {
  return categories.find((category) => category.id === categoryId) ?? categories[0];
}

export function getCategoryName(categoryId) {
  return getCategory(categoryId).name;
}
