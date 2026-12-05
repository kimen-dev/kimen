import { tokenStylesheets } from '@kimen/elements/hydrate';

export default function Layout({ children }) {
  return (
    <html lang="en" data-ki-theme="onmars" data-ki-color-scheme="light">
      <head>
        {tokenStylesheets(['ki-alert']).map((sheet) => (
          <link key={sheet} rel="stylesheet" href={`/tokens/${sheet.split('/').at(-1)}.css`} />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}
