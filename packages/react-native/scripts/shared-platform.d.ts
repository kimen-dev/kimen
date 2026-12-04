// ECMAScript does not declare this platform API. Both native and web provide it.
declare class URL {
  constructor(input: string, base?: string | URL);
  readonly origin: string;
  readonly hostname: string;
  readonly protocol: string;
  readonly username: string;
  readonly password: string;
  readonly href: string;
}

declare const performance: { now(): number };
declare function setTimeout(callback: () => void, delay: number): number;
declare function structuredClone<T>(value: T): T;
