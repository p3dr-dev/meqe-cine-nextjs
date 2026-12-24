'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { track } from '@/lib/shared/track';

type ReferrerGroup = 'direct' | 'social' | 'organic' | 'internal';

function referrerGroup(): ReferrerGroup {
  const ref = document.referrer;
  if (!ref) return 'direct';
  try {
    const host = new URL(ref).hostname.toLowerCase();
    if (host === location.hostname) return 'internal';
    if (/(google|bing|duckduckgo|yahoo|baidu|yandex|ecosia)/.test(host)) return 'organic';
    if (/(instagram|facebook|fb\.com|whatsapp|wa\.me)/.test(host)) return 'social';
    return 'direct';
  } catch {
    return 'direct';
  }
}

export default function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    track('page_view', { referrer_group: referrerGroup() });
  }, [pathname]);
  return null;
}
