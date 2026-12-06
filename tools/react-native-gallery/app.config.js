module.exports = ({ config }) => {
  const direction = process.env.KIMEN_GALLERY_DIRECTION;
  return {
    ...config,
    name: 'Native component gallery',
    slug: 'native-component-gallery',
    platforms: ['ios', 'android'],
    updates: { enabled: false },
    extra: {
      ...config.extra,
      // Expo Go applies these manifest flags when it loads the project.
      supportsRTL: direction !== 'ltr',
      forcesRTL: direction === 'rtl',
    },
  };
};
