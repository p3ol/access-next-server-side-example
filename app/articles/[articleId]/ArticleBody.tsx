'use client';

import { type ComponentProps, useState } from 'react';
import {
  type AccessReleaseEvent,
  AccessContext,
  AuditContext,
  Paywall,
  Pixel,
} from '@poool/react-access';

import type { ArticlePreview } from '~/types';
import { type ReleaseResult, releaseArticle } from '~/actions';
import SignaturePanel, { type ReleaseState } from './SignaturePanel';

type AccessConfig = NonNullable<ComponentProps<typeof AccessContext>['config']>;

export interface ArticleBodyProps {
  article: ArticlePreview;
  forceWidget?: AccessConfig['force_widget'];
  withItemId?: boolean;
}

const ArticleBody = ({
  article,
  forceWidget,
  withItemId = true,
}: ArticleBodyProps) => {
  const [release, setRelease] = useState<ReleaseState>({ status: 'locked' });

  const config = {
    cookies_enabled: true,
    cookies_domain: 'localhost',
    debug: true,
    // Required when release signature is enabled: the signature is bound
    // to this item id, and checked again on our server
    ...withItemId && { itemId: String(article.id) },
    // A forced widget never gets a release signature
    ...forceWidget && { force_widget: forceWidget },
  };

  const onRelease = async (e: AccessReleaseEvent) => {
    setRelease({ status: 'verifying', widget: e.widget });

    const result: ReleaseResult = await releaseArticle(
      article.id,
      e.releaseSignature,
    );

    setRelease(result.unlocked
      ? { status: 'unlocked', claims: result.claims, content: result.content }
      : { status: 'refused', reason: result.reason });
  };

  return (
    <AuditContext
      appId={process.env.NEXT_PUBLIC_POOOL_ID as string}
      config={config}
      scriptUrl={process.env.NEXT_PUBLIC_POOOL_AUDIT_URL ||
        'https://assets.poool.fr/audit.min.js'}
    >
      <AccessContext
        appId={process.env.NEXT_PUBLIC_POOOL_ID as string}
        config={config}
        scriptUrl={process.env.NEXT_PUBLIC_POOOL_URL ||
          'https://assets.poool.fr/access.js'}
      >
        <p>
          { release.status === 'unlocked' ? release.content : article.preview }
        </p>
        <Paywall id="paywall" events={{ release: onRelease }} />
        <Pixel type="page-view" pageType="premium" />
      </AccessContext>

      <SignaturePanel release={release} />
    </AuditContext>
  );
};

export default ArticleBody;
