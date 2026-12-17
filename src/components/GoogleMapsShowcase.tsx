import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Album02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Call02Icon,
  Camera01Icon,
  Cancel01Icon,
  LinkSquare02Icon,
  Location01Icon,
  Maximize01Icon,
  Search01Icon,
  StarIcon,
} from '@hugeicons/core-free-icons';
import { PROPERTY_GALLERY } from '../data/hotelData';
import type { LiveGooglePlaceInfo } from '../hooks/useGoogleMapsPlace';

interface GoogleMapsShowcaseProps {
  placeInfo: LiveGooglePlaceInfo | null;
  loading: boolean;
  error: string | null;
  onSearchQuery: (queryText?: string) => void;
}

function PlacePhotoTile({
  uri,
  alt,
  attributionName,
  attributionUri,
  googleMapsUri,
  isGoogleMaps = false,
  onOpenLightbox,
}: {
  uri: string;
  alt: string;
  attributionName?: string;
  attributionUri?: string;
  googleMapsUri?: string;
  isGoogleMaps?: boolean;
  onOpenLightbox: () => void;
}) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div className="group bg-[#11151B]/60 backdrop-blur-xl border border-white/15 rounded-xl overflow-hidden flex flex-col justify-between shadow-[0_8px_30px_rgba(0,0,0,0.3)]">
      <div className="relative aspect-[4/3] w-full bg-[#090B0E]/70 overflow-hidden">
        {!imgErr ? (
          <>
            <button
              type="button"
              onClick={onOpenLightbox}
              aria-label={`Expand ${alt}`}
              className="w-full h-full block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B3B]"
            >
              <img
                src={uri}
                alt={alt}
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </button>
            <button
              type="button"
              onClick={onOpenLightbox}
              aria-label={`View full size ${alt}`}
              className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-[#090B0E]/70 backdrop-blur-md border border-white/15 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:bg-[#D99B3B] hover:text-[#090B0E]"
            >
              <HugeiconsIcon icon={Maximize01Icon} size={15} strokeWidth={1.75} />
            </button>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
            <HugeiconsIcon
              icon={Camera01Icon}
              size={28}
              strokeWidth={1.6}
              className="text-[#D99B3B]"
            />
            <span className="text-xs text-[#94A0B2]">
              {isGoogleMaps ? 'Google Maps photo unavailable' : 'Property photo unavailable'}
            </span>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#090B0E]/70 backdrop-blur-md border-t border-white/15 flex items-center justify-between gap-2 text-[11px] text-[#B8C0CC]">
        <span className="truncate">
          {isGoogleMaps ? 'Photo by ' : ''}
          {attributionUri ? (
            <a
              href={attributionUri}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#D3DAE3] hover:text-white underline underline-offset-2"
            >
              {attributionName || 'Google Maps Contributor'}
            </a>
          ) : (
            <span className="text-[#D3DAE3]">
              {attributionName || (isGoogleMaps ? 'Google Maps Contributor' : 'Burambira Heights')}
            </span>
          )}
        </span>

        {googleMapsUri && (
          <a
            href={googleMapsUri}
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

export function GoogleMapsShowcase({
  placeInfo,
  loading,
  error,
  onSearchQuery,
}: GoogleMapsShowcaseProps) {
  const [customQuery, setCustomQuery] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customQuery.trim()) return;
    setLightboxIndex(null);
    onSearchQuery(customQuery.trim());
  }

  const googlePhotos = placeInfo?.photos ?? [];

  const unifiedGallery = [
    ...PROPERTY_GALLERY.map((item) => ({
      uri: item.src,
      alt: item.alt,
      label: item.title,
      attributionName: 'Burambira Heights Property Archive',
      attributionUri: undefined as string | undefined,
      googleMapsURI: undefined as string | undefined,
      isGoogleMaps: false,
    })),
    ...googlePhotos.map((photo, idx) => ({
      uri: photo.uri,
      alt: `${placeInfo?.displayName || 'Burabira Heights'} photo ${idx + 1} from Google Maps`,
      label: `Google Maps Photo ${idx + 1}`,
      attributionName:
        photo.attributions[0]?.displayName || 'Google Maps Contributor',
      attributionUri: photo.attributions[0]?.uri,
      googleMapsURI: photo.googleMapsURI,
      isGoogleMaps: true,
    })),
  ];

  const activeLightboxPhoto =
    lightboxIndex !== null && unifiedGallery[lightboxIndex]
      ? unifiedGallery[lightboxIndex]
      : null;

  return (
    <section
      id="google-maps-profile"
      className="py-20 sm:py-24 border-t border-white/15 bg-[#090B0E]/45 backdrop-blur-sm"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#D99B3B] inline-flex items-center gap-1.5">
              <HugeiconsIcon icon={Album02Icon} size={15} strokeWidth={1.8} />
              <span>Verified Google Maps Gallery & Reviews</span>
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white [text-wrap:balance]">
              {placeInfo?.displayName || 'Burabira Heights on Google Maps'}
            </h2>
            <p className="text-sm sm:text-base text-[#C2C9D4] leading-relaxed">
              Live property details, verified coordinates, guest reviews, and full-resolution photography retrieved directly from Google Maps Platform.
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 w-full lg:w-auto lg:min-w-[340px]"
          >
            <div className="relative flex-1">
              <span className="text-[#94A0B2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <HugeiconsIcon icon={Search01Icon} size={16} strokeWidth={1.75} />
              </span>
              <input
                type="text"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                placeholder="Search listing (e.g., Burabira Heights)"
                className="w-full bg-[#090B0E]/65 backdrop-blur-md border border-white/15 rounded-lg pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-[#8692A6] focus:outline-none focus:border-[#D99B3B]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 text-xs font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {loading ? 'Loading...' : 'Lookup'}
            </button>
          </form>
        </div>

        {loading && !placeInfo ? (
          <div className="p-8 border border-white/15 rounded-xl bg-[#11151B]/60 backdrop-blur-xl text-sm text-[#C2C9D4]">
            Fetching verified info and imagery for Burabira Heights from Google Maps...
          </div>
        ) : error && !placeInfo ? (
          <div className="p-8 border border-white/15 rounded-xl bg-[#11151B]/60 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-white">{error}</p>
              <p className="text-xs text-[#A3ABB8]">
                You can try searching another variant like &ldquo;Burabira Heritage Heights Kabale&rdquo; above.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSearchQuery()}
              className="px-4 py-2 text-xs font-semibold border border-white/15 text-white rounded-lg hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              Retry Default Lookup
            </button>
          </div>
        ) : placeInfo ? (
          <div className="bg-[#11151B]/60 backdrop-blur-xl border border-white/15 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B8C0CC]">
                <span className="font-semibold text-white text-sm">
                  {placeInfo.displayName}
                </span>
                {placeInfo.rating !== undefined && (
                  <>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#D99B3B] tabular-nums">
                      <HugeiconsIcon icon={StarIcon} size={14} strokeWidth={2} />
                      {placeInfo.rating.toFixed(1)}
                      {placeInfo.userRatingCount !== undefined && (
                        <span className="text-[#94A0B2]">
                          ({placeInfo.userRatingCount} reviews)
                        </span>
                      )}
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="text-[#94A0B2]">
                  Matched via &ldquo;{placeInfo.matchedQuery}&rdquo;
                </span>
              </div>

              {placeInfo.editorialSummary && (
                <p className="text-sm text-[#D3DAE3] max-w-2xl">
                  {placeInfo.editorialSummary}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#A3ABB8]">
                {placeInfo.formattedAddress && (
                  <span className="inline-flex items-center gap-1.5">
                    <HugeiconsIcon
                      icon={Location01Icon}
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#D99B3B]"
                    />
                    <span>{placeInfo.formattedAddress}</span>
                  </span>
                )}
                {(placeInfo.nationalPhoneNumber || placeInfo.internationalPhoneNumber) && (
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <HugeiconsIcon
                      icon={Call02Icon}
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#D99B3B]"
                    />
                    <span>
                      {placeInfo.internationalPhoneNumber || placeInfo.nationalPhoneNumber}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {placeInfo.googleMapsURI && (
              <a
                href={placeInfo.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
              >
                <span>Open on Google Maps</span>
                <HugeiconsIcon icon={LinkSquare02Icon} size={14} strokeWidth={2} />
              </a>
            )}
          </div>
        ) : null}

        {/* Property & Google Maps Photos */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-lg font-semibold text-white inline-flex items-center gap-2">
              <HugeiconsIcon
                icon={Camera01Icon}
                size={18}
                strokeWidth={1.75}
                className="text-[#D99B3B]"
              />
              <span>Burambira Heights Photo Gallery</span>
            </h3>
            <span className="text-xs font-mono text-[#A3ABB8] tabular-nums">
              {unifiedGallery.length} photos · Click any photo to expand
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {unifiedGallery.map((photo, idx) => (
              <PlacePhotoTile
                key={`${photo.uri.slice(0, 48)}-${idx}`}
                uri={photo.uri}
                alt={photo.alt}
                attributionName={
                  photo.isGoogleMaps ? photo.attributionName : photo.label
                }
                attributionUri={photo.attributionUri}
                googleMapsUri={photo.googleMapsURI}
                isGoogleMaps={photo.isGoogleMaps}
                onOpenLightbox={() => setLightboxIndex(idx)}
              />
            ))}
          </div>
        </div>

        {/* Live Google Maps Reviews */}
        {placeInfo && placeInfo.reviews.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">
              Recent Google Maps Reviews
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {placeInfo.reviews.map((rev, idx) => (
                <article
                  key={`${rev.authorName}-${idx}`}
                  className="bg-[#11151B]/60 backdrop-blur-xl border border-white/15 rounded-xl p-6 space-y-3 shadow-[0_8px_30px_rgba(0,0,0,0.3)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      {rev.authorUri ? (
                        <a
                          href={rev.authorUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-semibold text-white hover:underline"
                        >
                          {rev.authorName}
                        </a>
                      ) : (
                        <div className="text-sm font-semibold text-white">
                          {rev.authorName}
                        </div>
                      )}
                      {rev.relativeTime && (
                        <div className="text-xs text-[#94A0B2]">
                          {rev.relativeTime}
                        </div>
                      )}
                    </div>
                    {rev.rating !== undefined && (
                      <div className="inline-flex items-center gap-1 font-mono text-xs text-[#D99B3B] tabular-nums">
                        <HugeiconsIcon icon={StarIcon} size={14} strokeWidth={2} />
                        <span>{rev.rating.toFixed(1)}</span>
                      </div>
                    )}
                  </div>

                  {rev.text && (
                    <p className="text-sm text-[#B8C0CC] leading-relaxed">
                      &ldquo;{rev.text}&rdquo;
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Glassmorphic Gallery Lightbox */}
      {activeLightboxPhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gallery photo viewer"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="relative w-full max-w-4xl bg-[#11151B]/85 backdrop-blur-2xl border border-white/20 rounded-xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.75)]">
            <div className="px-5 py-3.5 bg-[#090B0E]/70 border-b border-white/15 flex items-center justify-between gap-4">
              <div className="text-xs text-[#D3DAE3] font-mono tabular-nums">
                {activeLightboxPhoto.label} · Photo {lightboxIndex + 1} of{' '}
                {unifiedGallery.length}
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close gallery viewer"
                className="w-9 h-9 rounded-lg border border-white/15 text-[#D3DAE3] hover:text-white hover:bg-white/10 inline-flex items-center justify-center transition-colors"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.75} />
              </button>
            </div>

            <div className="relative aspect-[4/3] max-h-[70vh] w-full bg-[#090B0E] flex items-center justify-center">
              <img
                src={activeLightboxPhoto.uri}
                alt={activeLightboxPhoto.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />

              {unifiedGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + unifiedGallery.length) %
                          unifiedGallery.length
                      )
                    }
                    aria-label="Previous gallery photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg bg-[#090B0E]/75 backdrop-blur-md border border-white/15 text-white hover:bg-[#D99B3B] hover:text-[#090B0E] inline-flex items-center justify-center transition-colors"
                  >
                    <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % unifiedGallery.length)
                    }
                    aria-label="Next gallery photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg bg-[#090B0E]/75 backdrop-blur-md border border-white/15 text-white hover:bg-[#D99B3B] hover:text-[#090B0E] inline-flex items-center justify-center transition-colors"
                  >
                    <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} />
                  </button>
                </>
              )}
            </div>

            <div className="px-5 py-3 bg-[#090B0E]/75 border-t border-white/15 flex items-center justify-between gap-3 text-xs text-[#B8C0CC]">
              <span className="truncate">
                {activeLightboxPhoto.isGoogleMaps ? 'Photo by ' : ''}
                {activeLightboxPhoto.attributionUri ? (
                  <a
                    href={activeLightboxPhoto.attributionUri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white underline underline-offset-2"
                  >
                    {activeLightboxPhoto.attributionName}
                  </a>
                ) : (
                  <span className="text-white">
                    {activeLightboxPhoto.attributionName}
                  </span>
                )}
              </span>

              {activeLightboxPhoto.googleMapsURI && (
                <a
                  href={activeLightboxPhoto.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D99B3B] hover:text-[#E8AD4E] inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>View on Google Maps</span>
                  <HugeiconsIcon icon={LinkSquare02Icon} size={14} strokeWidth={1.75} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
