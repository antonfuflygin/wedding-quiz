'use client';

import { useEffect, useState } from 'react';

export function useCopyPlayerLink(slug: string) {
  const [playerUrl, setPlayerUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPlayerUrl(`${window.location.origin}/quiz/${slug}`);
  }, [slug]);

  const copyLink = async () => {
    await navigator.clipboard.writeText(playerUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return { playerUrl, copied, copyLink };
}
