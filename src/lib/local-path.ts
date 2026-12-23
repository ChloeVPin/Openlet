/** Only a path on this site: a link must not be able to send anyone elsewhere. */
export function localPath(path: unknown) {
  return typeof path === 'string' && /^\/(?![/\\])/.test(path) ? path : '/'
}
