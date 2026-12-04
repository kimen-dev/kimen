'use client';

import { useState } from 'react';

export function Interaction() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>React interactions {count}</button>;
}
