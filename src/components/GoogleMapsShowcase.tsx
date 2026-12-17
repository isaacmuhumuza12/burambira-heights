import { useState } from 'react';
import {
  Camera,
  ExternalLink,
  MapPin,
  Phone,
  Search,
  Star,
} from 'lucide-react';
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
}: {
  uri: string;
  alt: string;
  attributionName?: string;
  attributionUri?: string;
  googleMapsUri?: string;
}) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div className="group bg-[#11151B] border border-white/10 rounded-xl overflow-hidden flex flex-col justify-between">
      <div className="aspect-[4/3] w-full bg-[#090B0E] overflow-hidden">
        {!imgErr ? (
          <img
            src={uri}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
            <Camera className="w-7 h-7 text-[#D99B3B]" />
            <span className="text-xs text-[#94A0B2]">
              Google Maps photo unavailable
            </span>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-[#94A0B2]">
        <span className="truncate">
          Photo by{' '}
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
              {attributionName || 'Google Maps Contributor'}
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
            <ExternalLink className="w-3 h-3" />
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

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customQuery.trim()) return;
    onSearchQuery(customQuery.trim());
  }

  return (
    <section
      id="google-maps-profile"
      className="py-20 sm:py-24 border-t border-white/10 bg-[#0D1015]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#D99B3B]">
              Verified Google Maps Listing & Imagery
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white [text-wrap:balance]">
              {placeInfo?.displayName || 'Burabira Heights on Google Maps'}
            </h2>
            <p className="text-sm sm:text-base text-[#A3ABB8] leading-relaxed">
              Live property details, verified coordinates, guest reviews, and photography retrieved directly from Google Maps Platform.
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 w-full lg:w-auto lg:min-w-[340px]"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A0B2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                placeholder="Search listing (e.g., Burabira Heights)"
                className="w-full bg-[#090B0E] border border-white/15 rounded-lg pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-[#6B7688] focus:outline-none focus:border-[#D99B3B]"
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
          <div className="p-8 border border-white/10 rounded-xl bg-[#11151B] text-sm text-[#A3ABB8]">
            Fetching verified info and imagery for Burabira Heights from Google Maps...
          </div>
        ) : error && !placeInfo ? (
          <div className="p-8 border border-white/10 rounded-xl bg-[#11151B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-white">{error}</p>
              <p className="text-xs text-[#94A0B2]">
                You can try searching another variant like &ldquo;Burabira Heritage Heights Kabale&rdquo; above.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSearchQuery()}
              className="px-4 py-2 text-xs font-semibold border border-white/15 text-white rounded-lg hover:bg-white/5 whitespace-nowrap shrink-0"
            >
              Retry Default Lookup
            </button>
          </div>
        ) : placeInfo ? (
          <div className="space-y-10">
            {/* Summary Info Strip */}
            <div className="bg-[#11151B] border border-white/10 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B8C0CC]">
                  <span className="font-semibold text-white text-sm">
                    {placeInfo.displayName}
                  </span>
                  {placeInfo.rating !== undefined && (
                    <>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#D99B3B] tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-current" />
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
                      <MapPin className="w-3.5 h-3.5 text-[#D99B3B]" />
                      <span>{placeInfo.formattedAddress}</span>
                    </span>
                  )}
                  {(placeInfo.nationalPhoneNumber || placeInfo.internationalPhoneNumber) && (
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-[#D99B3B]" />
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
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {/* Live Google Maps Photos */}
            {placeInfo.photos.length > 0 ? (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">
                  Google Maps Property Photos
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {placeInfo.photos.map((photo, idx) => (
                    <PlacePhotoTile
                      key={`${photo.uri.slice(0, 48)}-${idx}`}
                      uri={photo.uri}
                      alt={`${placeInfo.displayName} photo ${idx + 1} from Google Maps`}
                      attributionName={photo.attributions[0]?.displayName}
                      attributionUri={photo.attributions[0]?.uri}
                      googleMapsUri={photo.googleMapsURI}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-6 border border-white/10 rounded-xl bg-[#11151B] text-xs text-[#94A0B2]">
                This Google Maps listing currently has no public user photos attached via Places API.
              </div>
            )}

            {/* Live Google Maps Reviews */}
            {placeInfo.reviews.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">
                  Recent Google Maps Reviews
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {placeInfo.reviews.map((rev, idx) => (
                    <article
                      key={`${rev.authorName}-${idx}`}
                      className="bg-[#11151B] border border-white/10 rounded-xl p-6 space-y-3"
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
                            <Star className="w-3.5 h-3.5 fill-current" />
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
        ) : null}
      </div>
    </section>
  );
}
