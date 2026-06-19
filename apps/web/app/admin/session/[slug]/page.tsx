'use client';

import { useParams } from 'next/navigation';
import { AdminSessionWidget } from '@/widgets/admin-session';

export default function Page() {
  const { slug } = useParams();
  return <AdminSessionWidget slug={slug as string} />;
}
