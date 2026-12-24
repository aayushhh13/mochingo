const keyboardFocus = (el) => {
  try {
    return el.matches(':focus-visible');
  } catch {
    return false;
  }
};

/* Downloads a page as soon as the learner points at its button */
export const prefetchOn = (onPrefetch, mode) => ({
  onPointerEnter: (e) => {
    if (e.pointerType === 'mouse') onPrefetch?.(mode);
  },
  onFocus: (e) => {
    if (keyboardFocus(e.currentTarget)) onPrefetch?.(mode);
  },
});
