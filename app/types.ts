export interface ArticleItem {
  id: number;
  title: string;
  header?: string;
  content: string;
  preview?: string;
}

// What the browser gets before release: never the full content
export type ArticlePreview = Omit<ArticleItem, 'content'>;
