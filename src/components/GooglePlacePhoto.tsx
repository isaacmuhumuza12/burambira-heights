import { type ReactNode, useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { LinkSquare02Icon } from '@hugeicons/core-free-icons';
import type { PlacePhotoItem } from '../hooks/useGoogleMapsPlace';

interface GooglePlacePhotoProps {
  photo: PlacePhotoItem | null;
  alt: string;
  loading?: boolean;
  className?: string;
  imgClassName?: string;
  attributionPlacement?: 'bar' | 'overlay';
  fallback: ReactNode;
}

export function GooglePlacePhoto({
  photo,
  alt,
  loading = false,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  attributionPlacement = 'bar',
  fallback,
}: GooglePlacePhotoProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photo?.uri]);

  if (!photo || imgError) {
    if (loading && !photo) {
      return (
        <div
          className={`w-full h-full bg-gradient-to-br from-[#141922] via-[#0E1218] to-[#090B0E] animate-pulse ${className}`}
          aria-label="Loading Google Maps photo"
        />
      );
    }
    return <>{fallback}</>;
  }

  const primaryAttr = photo.attributions[0];
  const attributionName = primaryAttr?.displayName || 'Google Maps Contributor';
  const attributionUri = primaryAttr?.uri;

  if (attributionPlacement === 'overlay') {
    return (
      <div className={`relative w-full h-full ${className}`}>
        <img
          src={photo.uri}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={imgClassName}
        />
        <div className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded bg-[#090B0E]/80 border border-white/10 text-[11px] text-[#D3DAE3] flex items-center gap-1.5 max-w-[260px]">
          <span className="truncate">
            Photo via Google Maps ·{' '}
            {attributionUri ? (
              <a
                href={attributionUri}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-white"
              >
                {attributionName}
              </a>
            ) : (
              <span>{attributionName}</span>
            )}
          </span>
          {photo.googleMapsURI && (
            <a
              href={photo.googleMapsURI}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View photo source on Google Maps"
              className="text-[#D99B3B] hover:text-[#E8AD4E] shrink-0"
            >
              <HugeiconsIcon icon={LinkSquare02Icon} size={13} strokeWidth={1.75} />
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full h-full flex flex-col ${className}`}>
      <div className="flex-1 min-h-0 overflow-hidden bg-[#090B0E]">
        <img
          src={photo.uri}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={imgClassName}
        />
      </div>
      <div className="px-4 py-2 bg-[#090B0E]/75 backdrop-blur-md border-t border-white/15 flex items-center justify-between gap-2 text-[11px] text-[#B8C0CC] shrink-0">
        <span className="truncate">
          Google Maps photo by{' '}
          {attributionUri ? (
            <a
              href={attributionUri}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#D3DAE3] hover:text-white underline underline-offset-2"
            >
              {attributionName}
            </a>
          ) : (
            <span className="text-[#D3DAE3]">{attributionName}</span>
          )}
        </span>
        {photo.googleMapsURI && (
          <a
            href={photo.googleMapsURI}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#D99B3B] hover:text-[#E8AD4E] inline-flex items-center gap-1 shrink-0"
          >
            <span>Source</span>
            <HugeiconsIcon icon={LinkSquare02Icon} size={13} strokeWidth={1.75} />
          </a>
        )}
      </div>
    </div>
  );
}
