/* A file that could not be downloaded, as opposed to a bug in the page */
export const isLoadError = (e) =>
  e?.name === 'ChunkLoadError' ||
  /dynamically imported module|importing a module script|failed to fetch|unable to preload|load failed/i.test(e?.message || '');
