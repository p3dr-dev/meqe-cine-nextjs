import { headers } from 'next/headers';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

/** JSON-LD BreadcrumbList; o script usa o nonce da CSP da requisição. */
export default async function BreadcrumbJsonLd({ items }: { items: BreadcrumbItem[] }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const baseUrl = process.env.APP_BASE_URL ?? 'http://localhost:3000';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: baseUrl + item.path,
    })),
  };
  return (
    <script
      type="application/ld+json"
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
