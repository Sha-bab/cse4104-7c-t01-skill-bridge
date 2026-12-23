import { useEffect, useState } from 'react';
import { api } from '../services/api';

// Avatars stream behind the Bearer token, so load them as blobs.
export default function Avatar({ userId, name, has, version = '' }: { userId?: string; name: string; has?: boolean; version?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!userId || !has) { setSrc(null); return; }
    let url: string | undefined;
    api.get(`/users/${userId}/avatar`, { responseType: 'blob' })
      .then((r) => { url = URL.createObjectURL(r.data); setSrc(url); }).catch(() => setSrc(null));
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [userId, has, version]);
  return src
    ? <img src={src} alt={`${name}'s photo`} className="h-16 w-16 rounded-full border-2 border-bridge object-cover" />
    : <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-bridge bg-bridge-mist text-lg font-semibold text-bridge-deep">
        {name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>;
}
