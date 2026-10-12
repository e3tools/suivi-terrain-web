import { useEffect, useState } from 'react';
import { fetchBlob } from '../api/client';
import { t } from '../i18n';

/** An image served behind auth: fetched with the Authorization header and shown as a blob URL. */
export function AuthImage({
  path,
  alt,
  className,
  fallback,
}: {
  path: string;
  alt: string;
  className?: string;
  /** Shown instead of the default message when the image cannot be loaded. */
  fallback?: React.ReactNode;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let objectUrl: string | null = null;
    let live = true;
    setUrl(null);
    setFailed(false);
    fetchBlob(path)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (live) setUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);
  if (failed) return fallback !== undefined ? <>{fallback}</> : <p className="text-secondary small mb-0">{t('visit.photoError')}</p>;
  if (!url) return <div className={`img-placeholder ${className ?? ''}`} role="status" aria-label={t('app.loading')} />;
  return <img className={className} src={url} alt={alt} />;
}
