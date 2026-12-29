'use client';

import * as React from 'react';
import { ImageOff } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface SafeImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackIcon?: React.ReactNode;
  fallbackText?: string | null;
  wrapperClassName?: string;
  withOutline?: boolean;
}

export function SafeImage({
  src,
  alt = '',
  className,
  wrapperClassName,
  fallbackIcon,
  fallbackText = null,
  withOutline = true,
  loading = 'lazy',
  onLoad,
  onError,
  ...props
}: SafeImageProps) {
  const normalizedSrc = typeof src === 'string' ? src.trim() : '';
  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const [status, setStatus] = React.useState<'loading' | 'loaded' | 'error'>(
    normalizedSrc ? 'loading' : 'error'
  );

  React.useEffect(() => {
    if (!normalizedSrc) {
      setStatus('error');
      return;
    }

    const img = imgRef.current;
    if (img && img.complete) {
      setStatus(img.naturalWidth > 0 ? 'loaded' : 'error');
      return;
    }

    setStatus('loading');
  }, [normalizedSrc]);

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-slate-100',
        withOutline && 'outline outline-1 -outline-offset-1 outline-black/10',
        wrapperClassName
      )}
    >
      {status === 'loading' && (
        <Skeleton className="absolute inset-0 h-full w-full rounded-none" aria-hidden="true" />
      )}

      {status === 'error' ? (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-100 px-3 text-center text-slate-400"
          role="img"
          aria-label={alt || fallbackText || 'Gambar tidak tersedia'}
        >
          {fallbackIcon ?? <ImageOff className="h-7 w-7 stroke-[1.5]" aria-hidden="true" />}
          {fallbackText && (
            <span className="text-[11px] font-medium leading-tight text-slate-500">
              {fallbackText}
            </span>
          )}
        </div>
      ) : (
        <img
          ref={imgRef}
          src={normalizedSrc}
          alt={alt}
          loading={loading}
          className={cn(
            'h-full w-full object-cover transition-opacity duration-200 motion-reduce:transition-none',
            status === 'loaded' ? 'opacity-100' : 'opacity-0',
            className
          )}
          onLoad={(e) => {
            setStatus('loaded');
            onLoad?.(e);
          }}
          onError={(e) => {
            setStatus('error');
            onError?.(e);
          }}
          {...props}
        />
      )}
    </div>
  );
}
