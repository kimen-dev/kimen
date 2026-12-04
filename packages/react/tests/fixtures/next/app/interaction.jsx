'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function Interaction() {
  const [count, setCount] = useState(0);
  const router = useRouter();
  return (
    <>
      <button onClick={() => setCount(count + 1)}>React interactions {count}</button>
      <button onClick={() => router.refresh()}>Refresh server segment</button>
    </>
  );
}
