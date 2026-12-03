globalThis.setTimeout(() => {
  throw new Error('imported helper startup failed');
}, 2000);
