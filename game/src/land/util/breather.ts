/** Lets the page go on drawing while something long is made: call it between small pieces of the work, and it stands back for a moment whenever `most` milliseconds have gone by. */
export const breather = (most = 6) => {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < most) return;
    await new Promise<void>((go) => setTimeout(go));
    since = performance.now();
  };
};
