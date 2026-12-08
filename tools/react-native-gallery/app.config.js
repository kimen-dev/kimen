module.exports = ({ config }) => {
  const direction = process.env.KIMEN_GALLERY_DIRECTION;
  return {
    ...config,
    name: 'Native component gallery',
    slug: 'kimen',
    platforms: ['ios', 'android'],
    updates: { enabled: false },
    extra: {
      ...config.extra,
      // The Expo project this gallery publishes to (EAS).
      eas: { projectId: '0cc1a8d4-f4b9-466a-a45d-aacc73fdca08' },
      // Expo Go applies these manifest flags when it loads the project.
      supportsRTL: direction !== 'ltr',
      forcesRTL: direction === 'rtl',
    },
  };
};
