import { notFound } from 'next/navigation';

import { articles } from '~/db';
import ArticleBody, { type ArticleBodyProps } from './ArticleBody';
import DemoControls from './DemoControls';

export interface ArticleProps {
  params: Promise<{ articleId: string }>;
  searchParams: Promise<{ forceWidget?: string; itemId?: string }>;
}

const Article = async ({ params, searchParams }: ArticleProps) => {
  const { articleId } = await params;
  const { forceWidget, itemId } = await searchParams;
  const article = articles.find(a => a.id === Number(articleId));

  if (!article) {
    notFound();
  }

  // The full content stays on the server until the release is verified
  const { content: _content, ...preview } = article;

  return (
    <div className="flex flex-col items-center px-4">
      <div className="w-full max-w-3xl">
        <DemoControls articleId={article.id} />
        <h1 className="text-4xl font-bold my-10 text-center">
          { article.title }
        </h1>
        <p className="mb-10">{ article.header }</p>
        <ArticleBody
          article={preview}
          forceWidget={forceWidget as ArticleBodyProps['forceWidget']}
          withItemId={itemId !== 'none'}
        />
      </div>
    </div>
  );
};

export default Article;
