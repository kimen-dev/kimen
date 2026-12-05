declare module '*.png' {
  import type { ImageRequireSource } from 'react-native';

  const asset: ImageRequireSource;
  export default asset;
}
