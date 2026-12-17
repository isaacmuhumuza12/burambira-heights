import { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';

export interface PlacePhotoItem {
  uri: string;
  googleMapsURI?: string;
  attributions: Array<{
    displayName: string;
    uri?: string;
  }>;
}

export interface PlaceReviewItem {
  authorName: string;
  authorUri?: string;
  rating?: number;
  text?: string;
  relativeTime?: string;
  googleMapsURI?: string;
}

export interface LiveGooglePlaceInfo {
  id: string;
  displayName: string;
  formattedAddress?: string;
  location?: { lat: number; lng: number };
  rating?: number;
  userRatingCount?: number;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  googleMapsURI?: string;
  websiteURI?: string;
  editorialSummary?: string;
  weekdayDescriptions?: string[];
  photos: PlacePhotoItem[];
  reviews: PlaceReviewItem[];
  matchedQuery: string;
}

interface RawLatLng {
  lat: (() => number) | number;
  lng: (() => number) | number;
}

interface RawPhoto {
  getURI: (opts?: { maxWidth?: number; maxHeight?: number }) => string;
  googleMapsURI?: string;
  authorAttributions?: Array<{
    displayName?: string;
    uri?: string;
  }>;
}

interface RawReview {
  authorAttribution?: {
    displayName?: string;
    uri?: string;
  };
  rating?: number;
  text?: string;
  relativePublishTimeDescription?: string;
  googleMapsURI?: string;
}

interface RawPlace {
  id?: string;
  displayName?: string;
  formattedAddress?: string;
  location?: RawLatLng;
  rating?: number;
  userRatingCount?: number;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  googleMapsURI?: string;
  websiteURI?: string;
  editorialSummary?: string;
  regularOpeningHours?: {
    weekdayDescriptions?: string[];
  };
  photos?: RawPhoto[];
  reviews?: RawReview[];
  fetchFields?: (opts: { fields: string[] }) => Promise<void>;
}

interface PlacesLibraryLike {
  Place: {
    searchByText: (req: {
      textQuery: string;
      fields: string[];
      maxResultCount?: number;
      language?: string;
      region?: string;
    }) => Promise<{ places?: RawPlace[] }>;
  };
}

const DEFAULT_QUERIES = [
  'Burabira Heights Kabale Uganda',
  'Burambira Heights Kabale Uganda',
  'Burambira Heritage Heights Kabale',
];

const CORE_SEARCH_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'photos',
  'googleMapsURI',
];

const DETAIL_FIELDS = [
  'rating',
  'userRatingCount',
  'reviews',
  'nationalPhoneNumber',
  'internationalPhoneNumber',
  'websiteURI',
  'regularOpeningHours',
  'editorialSummary',
];

function extractLatLng(loc?: RawLatLng): { lat: number; lng: number } | undefined {
  if (!loc) return undefined;
  const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
  const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
  if (typeof lat === 'number' && typeof lng === 'number') {
    return { lat, lng };
  }
  return undefined;
}

export function useGoogleMapsPlace() {
  const placesLib = useMapsLibrary('places') as unknown as PlacesLibraryLike | null;
  const [placeInfo, setPlaceInfo] = useState<LiveGooglePlaceInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchedRef = useRef(false);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const fetchPlace = useCallback(
    async (customQuery?: string) => {
      if (!placesLib) return;
      if (inFlightRef.current) {
        await inFlightRef.current;
        return;
      }

      const queries = customQuery?.trim() ? [customQuery.trim()] : DEFAULT_QUERIES;

      const run = async () => {
        setLoading(true);
        setError(null);

        try {
          let matchedPlace: RawPlace | undefined;
          let matchedQuery = queries[0];

          for (const q of queries) {
            const response = await placesLib.Place.searchByText({
              textQuery: q,
              fields: CORE_SEARCH_FIELDS,
              maxResultCount: 3,
              language: 'en',
              region: 'UG',
            });
            if (response.places && response.places.length > 0) {
              matchedPlace = response.places[0];
              matchedQuery = q;
              break;
            }
          }

          if (!matchedPlace) {
            setError(
              'No Google Maps listing matched that query. Try searching "Burabira Heights Kabale" or "Lake Bunyonyi Kabale".'
            );
            setPlaceInfo(null);
            return;
          }

          if (typeof matchedPlace.fetchFields === 'function') {
            try {
              await matchedPlace.fetchFields({ fields: DETAIL_FIELDS });
            } catch (detailErr: unknown) {
              const detailMsg =
                detailErr instanceof Error ? detailErr.message : String(detailErr);
              if (
                detailMsg.includes('RESOURCE_EXHAUSTED') ||
                detailMsg.includes('OVER_QUERY_LIMIT') ||
                detailMsg.includes('429')
              ) {
                window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
              }
            }
          }

          const photos: PlacePhotoItem[] = (matchedPlace.photos || [])
            .slice(0, 10)
            .map((photo) => ({
              uri: photo.getURI({ maxWidth: 1200, maxHeight: 900 }),
              googleMapsURI: photo.googleMapsURI,
              attributions: (photo.authorAttributions || []).map((attr) => ({
                displayName: attr.displayName || 'Google Maps Contributor',
                uri: attr.uri,
              })),
            }));

          const reviews: PlaceReviewItem[] = (matchedPlace.reviews || [])
            .slice(0, 4)
            .map((rev) => ({
              authorName: rev.authorAttribution?.displayName || 'Google Maps Guest',
              authorUri: rev.authorAttribution?.uri,
              rating: rev.rating,
              text: rev.text,
              relativeTime: rev.relativePublishTimeDescription,
              googleMapsURI: rev.googleMapsURI,
            }));

          setPlaceInfo({
            id: matchedPlace.id || '',
            displayName: matchedPlace.displayName || 'Burambira Heights',
            formattedAddress: matchedPlace.formattedAddress,
            location: extractLatLng(matchedPlace.location),
            rating: matchedPlace.rating,
            userRatingCount: matchedPlace.userRatingCount,
            nationalPhoneNumber: matchedPlace.nationalPhoneNumber,
            internationalPhoneNumber: matchedPlace.internationalPhoneNumber,
            googleMapsURI: matchedPlace.googleMapsURI,
            websiteURI: matchedPlace.websiteURI,
            editorialSummary: matchedPlace.editorialSummary,
            weekdayDescriptions: matchedPlace.regularOpeningHours?.weekdayDescriptions,
            photos,
            reviews,
            matchedQuery,
          });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          if (
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('OVER_QUERY_LIMIT') ||
            msg.includes('429')
          ) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setError('Unable to retrieve Google Maps Place details right now.');
        } finally {
          setLoading(false);
          inFlightRef.current = null;
        }
      };

      const promise = run();
      inFlightRef.current = promise;
      await promise;
    },
    [placesLib]
  );

  useEffect(() => {
    if (!placesLib || fetchedRef.current) return;
    fetchedRef.current = true;
    void fetchPlace();
  }, [placesLib, fetchPlace]);

  const searchPlace = useCallback(
    (queryText?: string) => {
      fetchedRef.current = true;
      void fetchPlace(queryText);
    },
    [fetchPlace]
  );

  return { placeInfo, loading, error, searchPlace };
}
