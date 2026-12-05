export function toPosixPath(path) {
  return path.replaceAll('\\', '/');
}
