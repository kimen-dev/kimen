/** Return the native-only spec directory for a repository-relative path. */
export function nativeSpecForPath(path) {
  return /^specs\/([0-9]{3}-react-native-[^/]+)(?:\/|$)/u.exec(path)?.[1];
}
