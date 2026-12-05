interface ObservedPaste {
  trusted: boolean;
  text: string | undefined;
}

export function observePlainTextPaste(target: EventTarget): () => ObservedPaste | undefined {
  let captured: ObservedPaste | undefined;
  target.addEventListener(
    'paste',
    (event) => {
      const paste = event as ClipboardEvent;
      captured = { trusted: paste.isTrusted, text: paste.clipboardData?.getData('text/plain') };
    },
    { once: true },
  );
  return () => captured;
}
