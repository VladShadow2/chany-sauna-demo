import { useState } from 'react';

type PhotoProps = {
  src: string;
  alt: string;
  eager?: boolean;
  position?: string;
  fallback: string;
};

export function Photo({ src, alt, eager = false, position = 'center', fallback }: PhotoProps) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <div className="photo-fallback" style={{ background: fallback }} role="img" aria-label={alt} />;
  }
  return (
    <img
      src={src}
      alt={alt}
      style={{ objectPosition: position }}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'low'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
