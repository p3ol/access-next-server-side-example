import Link from 'next/link';

import { articles } from '~/db';

export default function Home () {
  return (
    <main className="flex min-h-screen">
      <div className="m-auto flex flex-col gap-4">
        <h1 className="text-2xl font-bold">Premium articles</h1>
        { articles.map(article => (
          <Link
            key={article.id}
            href={`/articles/${article.id}`}
            className="underline"
          >
            { article.title }
          </Link>
        )) }
      </div>
    </main>
  );
}
