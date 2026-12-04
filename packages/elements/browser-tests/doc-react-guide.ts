import { exampleCodeBlocks } from './doc-example-markdown';

export const reactGuideFile = 'site/docs/src/content/docs/guides/react.mdx';
export const reactGuideFiles = import.meta.glob<string>(
  '../../../site/docs/src/content/docs/guides/react.mdx',
  { query: '?raw', import: 'default', eager: true },
);

export function reactGuideExample(marker: string): string {
  const [markdown] = Object.values(reactGuideFiles);
  if (markdown === undefined) throw new Error('Missing React integration guide');
  const matches = exampleCodeBlocks(markdown).filter(
    ({ lang, value }) => lang === 'html' && value.includes(marker),
  );
  const [example] = matches;
  if (matches.length !== 1 || !example) throw new Error(`Expected one guide example for ${marker}`);
  return example.value;
}

export function recordGuideSubmissions(form: HTMLFormElement): FormData[] {
  const submissions: FormData[] = [];
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submissions.push(new FormData(form, event.submitter));
  });
  return submissions;
}
