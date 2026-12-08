'use server';

import { articles } from '~/db';
import {
  type ReleaseClaims,
  type ReleaseRefusal,
  ReleaseError,
  verifyReleaseSignature,
} from '~/signature';

export type ReleaseResult =
  | { unlocked: true; content: string; claims: ReleaseClaims }
  | { unlocked: false; reason: ReleaseRefusal | 'not_found' };

/**
 * Called by the browser on the Poool `release` event. The full content only
 * leaves the server once the release signature has been verified.
 */
export async function releaseArticle (
  articleId: number,
  releaseSignature?: string,
): Promise<ReleaseResult> {
  const article = articles.find(a => a.id === articleId);

  if (!article) {
    return { unlocked: false, reason: 'not_found' };
  }

  try {
    const claims = await verifyReleaseSignature(
      releaseSignature,
      String(article.id),
    );

    console.info('[release] unlocked', { article: article.id, claims });

    return { unlocked: true, content: article.content, claims };
  } catch (e) {
    if (!(e instanceof ReleaseError)) {
      throw e;
    }

    console.warn('[release] refused', { article: article.id, reason: e.reason });

    return { unlocked: false, reason: e.reason };
  }
}
