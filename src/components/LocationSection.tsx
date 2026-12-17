import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { signInWithPopup } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  AdvancedMarker,
  type AdvancedMarkerProps,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  APILoadingStatus,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Send,
  CheckCircle2,
} from 'lucide-react';
import {
  HOTEL_CONTACT,
  REGIONAL_LANDMARKS,
  type RegionalLandmark,
} from '../data/hotelData';
import type { LiveGooglePlaceInfo } from '../hooks/useGoogleMapsPlace';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';

const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

interface LatLngPoint {
  lat: number;
  lng: number;
}

type MarkerElementInstance = Parameters<typeof InfoWindow>[0]['anchor'];

interface MapPolyline {
  setOptions: (opts: {
    strokeColor?: string;
    strokeWeight?: number;
    strokeOpacity?: number;
  }) => void;
  setMap: (map: unknown | null) => void;
  getMap: () => unknown | null;
}

interface ComputedRouteResult {
  createPolylines: () => MapPolyline[];
  viewport?: unknown;
  distanceMeters?: number;
  durationMillis?: number;
}

interface RoutesLibraryLike {
  Route: {
    computeRoutes: (req: {
      origin: string | LatLngPoint;
      destination: LatLngPoint;
      travelMode: string;
      fields: string[];
    }) => Promise<{ routes?: ComputedRouteResult[] }>;
  };
}

interface AdvancedMarkerWithRefProps extends AdvancedMarkerProps {
  onMarkerClick: (marker: NonNullable<MarkerElementInstance>) => void;
}

function AdvancedMarkerWithRef({
  children,
  onMarkerClick,
  ...rest
}: AdvancedMarkerWithRefProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  return (
    <AdvancedMarker
      ref={markerRef}
      onClick={() => {
        if (marker) onMarkerClick(marker);
      }}
      {...rest}
    >
      {children}
    </AdvancedMarker>
  );
}

interface RouteOverlayProps {
  origin: string | LatLngPoint | null;
  destination: LatLngPoint;
  onRouteResult: (info: {
    distanceKm: string;
    durationText: string;
  } | null) => void;
  onRouteError: (message: string | null) => void;
  onRouteLoading: (loading: boolean) => void;
}

type ComputeRoutesPromise = Promise<{ routes?: ComputedRouteResult[] }>;

function serializeEndpoint(value: string | LatLngPoint | null): string {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  return `${value.lat},${value.lng}`;
}

function RouteOverlay({
  origin,
  destination,
  onRouteResult,
  onRouteError,
  onRouteLoading,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as unknown as RoutesLibraryLike | null;
  const polylinesRef = useRef<MapPolyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const originRef = useRef(origin);
  const destRef = useRef(destination);
  const onResultRef = useRef(onRouteResult);
  const onErrorRef = useRef(onRouteError);
  const onLoadingRef = useRef(onRouteLoading);

  useEffect(() => {
    originRef.current = origin;
    destRef.current = destination;
    onResultRef.current = onRouteResult;
    onErrorRef.current = onRouteError;
    onLoadingRef.current = onRouteLoading;
  });

  const originKey = serializeEndpoint(origin);
  const destKey = serializeEndpoint(destination);

  useEffect(() => {
    if (!originKey || !destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onResultRef.current(null);
      onErrorRef.current(null);
      onLoadingRef.current(false);
      return;
    }

    if (!routesLib || !map) {
      onLoadingRef.current(false);
      return;
    }

    const requestKey = `${originKey}->${destKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      onLoadingRef.current(false);
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;
    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: originRef.current!,
        destination: destRef.current,
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorRef.current(null);
    onLoadingRef.current(true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);

        if (!routes || routes.length === 0) {
          onResultRef.current(null);
          onErrorRef.current('No drivable route found from that origin.');
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#D99B3B',
            strokeWeight: 5,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          (map as { fitBounds: (b: unknown) => void }).fitBounds(primaryRoute.viewport);
        }

        const km = ((primaryRoute.distanceMeters ?? 0) / 1000).toFixed(1);
        const totalMins = Math.max(1, Math.round((primaryRoute.durationMillis ?? 0) / 60000));
        const hours = Math.floor(totalMins / 60);
        const mins = totalMins % 60;
        const durationText = hours > 0 ? `${hours}h ${mins}m` : `${totalMins} min`;
        onResultRef.current({ distanceKm: `${km} km`, durationText });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);
        onResultRef.current(null);

        const rawMsg = err instanceof Error ? err.message : String(err);
        if (
          rawMsg.includes('RESOURCE_EXHAUSTED') ||
          rawMsg.includes('OVER_QUERY_LIMIT') ||
          rawMsg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onErrorRef.current('Route details could not be loaded for this origin.');
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

interface HotelMapCanvasProps {
  hotelPosition: LatLngPoint;
  hotelTitle: string;
  hotelSubtitle: string;
  selectedOrigin: string | LatLngPoint | null;
  onRouteResult: (info: { distanceKm: string; durationText: string } | null) => void;
  onRouteError: (msg: string | null) => void;
  onRouteLoading: (loading: boolean) => void;
}

function MapCenterSync({ position }: { position: LatLngPoint }) {
  const map = useMap();
  useEffect(() => {
    if (map) {
      map.panTo(position);
    }
  }, [map, position.lat, position.lng]);
  return null;
}

function HotelMapCanvas({
  hotelPosition,
  hotelTitle,
  hotelSubtitle,
  selectedOrigin,
  onRouteResult,
  onRouteError,
  onRouteLoading,
}: HotelMapCanvasProps) {
  const status = useApiLoadingStatus();
  const [activeTarget, setActiveTarget] = useState<{
    title: string;
    subtitle: string;
    marker: NonNullable<MarkerElementInstance>;
  } | null>(null);

  const handleClose = useCallback(() => setActiveTarget(null), []);

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [status]);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="h-[440px] sm:h-[500px] w-full flex flex-col items-center justify-center p-6 text-center bg-[#0D1015] text-sm text-[#B8C0CC]">
        <MapPin className="w-8 h-8 text-[#D99B3B] mb-2" />
        <p className="font-medium text-white">{hotelTitle} · Kabale District</p>
        <p className="text-xs text-[#94A0B2] mt-1 font-mono">
          {hotelPosition.lat.toFixed(4)}° S, {hotelPosition.lng.toFixed(4)}° E
        </p>
      </div>
    );
  }

  return (
    <div className="h-[440px] sm:h-[500px] w-full relative">
      <GoogleMap
        defaultCenter={hotelPosition}
        defaultZoom={13}
        mapId="DEMO_MAP_ID"
        gestureHandling="cooperative"
        internalUsageAttributionIds={ATTRIBUTION_IDS}
        className="w-full h-full"
      >
        <MapCenterSync position={hotelPosition} />

        <AdvancedMarkerWithRef
          position={hotelPosition}
          title={hotelTitle}
          zIndex={1000}
          onMarkerClick={(marker) =>
            setActiveTarget({
              title: hotelTitle,
              subtitle: hotelSubtitle,
              marker,
            })
          }
        >
          <Pin background="#D99B3B" borderColor="#090B0E" glyphColor="#090B0E" />
        </AdvancedMarkerWithRef>

        {REGIONAL_LANDMARKS.map((landmark) => (
          <AdvancedMarkerWithRef
            key={landmark.id}
            position={landmark.position}
            title={landmark.name}
            onMarkerClick={(marker) =>
              setActiveTarget({
                title: landmark.name,
                subtitle: `${landmark.distanceLabel} · ${landmark.driveTimeLabel}`,
                marker,
              })
            }
          >
            <Pin background="#1E2530" borderColor="#D99B3B" glyphColor="#F2F4F7" />
          </AdvancedMarkerWithRef>
        ))}

        {activeTarget && (
          <InfoWindow anchor={activeTarget.marker} onCloseClick={handleClose}>
            <div className="text-slate-900 px-1 py-0.5 max-w-[220px]">
              <div className="font-semibold text-sm">{activeTarget.title}</div>
              <div className="text-xs text-slate-600 mt-0.5">{activeTarget.subtitle}</div>
            </div>
          </InfoWindow>
        )}

        <RouteOverlay
          origin={selectedOrigin}
          destination={hotelPosition}
          onRouteResult={onRouteResult}
          onRouteError={onRouteError}
          onRouteLoading={onRouteLoading}
        />
      </GoogleMap>
    </div>
  );
}

interface LocationSectionProps {
  user: User | null;
  placeInfo: LiveGooglePlaceInfo | null;
  hasMapsApiKey: boolean;
}

export function LocationSection({ user, placeInfo, hasMapsApiKey }: LocationSectionProps) {
  const hotelPosition = placeInfo?.location ?? HOTEL_CONTACT.coordinates;
  const hotelTitle = placeInfo?.displayName ?? HOTEL_CONTACT.hotelName;
  const hotelSubtitle =
    placeInfo?.formattedAddress ?? `${HOTEL_CONTACT.addressLine1}, ${HOTEL_CONTACT.addressLine2}`;
  const [selectedOrigin, setSelectedOrigin] = useState<string | LatLngPoint | null>(
    REGIONAL_LANDMARKS[0].position
  );
  const [activeOriginId, setActiveOriginId] = useState<string>(REGIONAL_LANDMARKS[0].id);
  const [customOriginInput, setCustomOriginInput] = useState('');
  const [routeSummary, setRouteSummary] = useState<{
    distanceKm: string;
    durationText: string;
  } | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  // Concierge Inquiry Form state
  const [senderName, setSenderName] = useState(user?.displayName || '');
  const [senderEmail, setSenderEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState<'reservations' | 'airport-transfer' | 'events-retreat' | 'general'>('airport-transfer');
  const [message, setMessage] = useState('');
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquirySent, setInquirySent] = useState(false);
  const [sendingInquiry, setSendingInquiry] = useState(false);

  useEffect(() => {
    if (user) {
      setSenderName((prev) => prev || user.displayName || '');
      setSenderEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  function handleSelectLandmarkRoute(landmark: RegionalLandmark) {
    setActiveOriginId(landmark.id);
    setSelectedOrigin(landmark.position);
  }

  function handleCustomRouteSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = customOriginInput.trim();
    if (!trimmed) return;
    setActiveOriginId('custom');
    setSelectedOrigin(trimmed);
  }

  async function handleSubmitInquiry(e: React.FormEvent) {
    e.preventDefault();
    setInquiryError(null);
    setInquirySent(false);

    if (senderName.trim().length < 2) {
      setInquiryError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      setInquiryError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 5) {
      setInquiryError('Please include a brief message for our Kabale concierge desk.');
      return;
    }

    setSendingInquiry(true);
    try {
      let activeUser = auth.currentUser;
      if (!activeUser) {
        const cred = await signInWithPopup(auth, googleProvider);
        activeUser = cred.user;
      }

      if (!activeUser || !activeUser.emailVerified) {
        setInquiryError('Please verify with Google Sign-In to submit a concierge inquiry.');
        setSendingInquiry(false);
        return;
      }

      const inquiryId = `INQ-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      try {
        await setDoc(doc(db, 'inquiries', inquiryId), {
          userId: activeUser.uid,
          senderName: senderName.trim().slice(0, 100),
          senderEmail: senderEmail.trim().slice(0, 160),
          topic,
          message: message.trim().slice(0, 1000),
          status: 'received',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `inquiries/${inquiryId}`);
      }

      setInquirySent(true);
      setMessage('');
    } catch (err) {
      setInquiryError(
        err instanceof Error ? err.message : 'Unable to send inquiry right now.'
      );
    } finally {
      setSendingInquiry(false);
    }
  }

  return (
    <section id="location" className="py-20 sm:py-24 border-t border-white/15 bg-[#090B0E]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#D99B3B]">
              05. Location, Directions & Concierge
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white [text-wrap:balance]">
              Burambira, Kabale District
            </h2>
            <p className="text-base text-[#C2C9D4] leading-relaxed">
              Situated along the elevated Burambira ridge just 12 minutes west of Kabale Town and 18 minutes from Lake Bunyonyi. Select an arrival point below to preview driving directions.
            </p>
          </div>

          <div className="text-xs font-mono text-[#C2C9D4] tabular-nums">
            {hotelPosition.lat.toFixed(4)}° · {hotelPosition.lng.toFixed(4)}°
          </div>
        </div>

        {/* Interactive Map + Route Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-8 rounded-xl overflow-hidden border border-white/15 bg-[#11151B]/60 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.35)]">
            {hasMapsApiKey ? (
              <HotelMapCanvas
                hotelPosition={hotelPosition}
                hotelTitle={hotelTitle}
                hotelSubtitle={hotelSubtitle}
                selectedOrigin={selectedOrigin}
                onRouteResult={setRouteSummary}
                onRouteError={setRouteError}
                onRouteLoading={setRouteLoading}
              />
            ) : (
              <div className="h-[440px] sm:h-[500px] flex flex-col items-center justify-center p-8 text-center space-y-2 bg-[#0D1015]">
                <MapPin className="w-8 h-8 text-[#D99B3B]" />
                <p className="text-sm font-medium text-white">
                  {hotelTitle} · Kabale District
                </p>
                <p className="text-xs text-[#94A0B2]">
                  {hotelSubtitle}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-[#11151B]/60 backdrop-blur-xl border border-white/15 rounded-xl p-6 flex flex-col justify-between space-y-6 shadow-[0_12px_36px_rgba(0,0,0,0.35)]">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white inline-flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-[#D99B3B]" />
                  <span>Route & Transfer Planner</span>
                </h3>
              </div>

              <div className="space-y-2">
                {REGIONAL_LANDMARKS.map((landmark) => {
                  const active = activeOriginId === landmark.id;
                  return (
                    <button
                      key={landmark.id}
                      type="button"
                      onClick={() => handleSelectLandmarkRoute(landmark)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        active
                          ? 'border-[#D99B3B] bg-[#D99B3B]/10'
                          : 'border-white/10 bg-[#090B0E] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">
                          {landmark.name}
                        </span>
                        <span className="text-[11px] font-mono text-[#D99B3B] tabular-nums shrink-0">
                          {landmark.driveTimeLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#94A0B2] mt-1">
                        {landmark.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleCustomRouteSubmit} className="space-y-2 pt-2">
                <label className="block text-xs font-medium text-[#B8C0CC]">
                  Or calculate route from any city / airport
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customOriginInput}
                    onChange={(e) => setCustomOriginInput(e.target.value)}
                    placeholder="e.g., Kigali or Entebbe"
                    className="flex-1 min-w-0 bg-[#090B0E] border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder:text-[#6B7688] focus:outline-none focus:border-[#D99B3B]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors whitespace-nowrap shrink-0"
                  >
                    Route
                  </button>
                </div>
              </form>
            </div>

            <div className="p-4 rounded-lg bg-[#090B0E]/65 backdrop-blur-md border border-white/15 space-y-1.5">
              <div className="text-[11px] text-[#94A0B2]">Active Route Estimate</div>
              {routeLoading ? (
                <div className="text-xs text-[#D3DAE3]">Computing Kabale road route...</div>
              ) : routeError ? (
                <div className="text-xs text-amber-300">{routeError}</div>
              ) : routeSummary ? (
                <div className="flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-lg font-semibold text-white">
                    {routeSummary.durationText}
                  </span>
                  <span className="text-xs text-[#D99B3B]">{routeSummary.distanceKm}</span>
                </div>
              ) : (
                <div className="text-xs text-[#94A0B2]">
                  Select a landmark above to view driving path.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Contact Details + Direct Concierge Inquiry Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
          <div className="lg:col-span-5 bg-[#11151B]/60 backdrop-blur-xl border border-white/15 rounded-xl p-6 sm:p-7 space-y-6 shadow-[0_12px_36px_rgba(0,0,0,0.35)]">
            <div className="space-y-1">
              <h3 className="text-xl font-semibold text-white">
                Direct Reception & Concierge
              </h3>
              <p className="text-xs text-[#94A0B2]">
                Owned & operated by Joseph Kahirimbanyi
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#D99B3B] shrink-0 mt-1" />
                <div>
                  <div className="font-medium text-white">
                    {placeInfo?.formattedAddress || HOTEL_CONTACT.addressLine1}
                  </div>
                  {!placeInfo?.formattedAddress && (
                    <div className="text-xs text-[#A3ABB8]">{HOTEL_CONTACT.addressLine2}</div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#D99B3B] shrink-0 mt-1" />
                <div className="font-mono text-xs space-y-0.5 tabular-nums">
                  <div className="text-white">
                    {placeInfo?.internationalPhoneNumber ||
                      placeInfo?.nationalPhoneNumber ||
                      HOTEL_CONTACT.phone}
                  </div>
                  <div className="text-[#A3ABB8]">{HOTEL_CONTACT.altPhone}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#D99B3B] shrink-0 mt-1" />
                <div className="text-xs text-white">{HOTEL_CONTACT.email}</div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#D99B3B] shrink-0 mt-1" />
                <div className="text-xs text-[#B8C0CC] font-mono tabular-nums">
                  Check-in {HOTEL_CONTACT.checkInTime} · Check-out {HOTEL_CONTACT.checkOutTime}
                </div>
              </div>

              {placeInfo?.googleMapsURI && (
                <div className="pt-2">
                  <a
                    href={placeInfo.googleMapsURI}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D99B3B] hover:text-[#E8AD4E] underline underline-offset-4"
                  >
                    <span>View Verified Google Maps Listing</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>

          <form
            onSubmit={handleSubmitInquiry}
            className="lg:col-span-7 bg-[#11151B]/60 backdrop-blur-xl border border-white/15 rounded-xl p-6 sm:p-7 space-y-4 shadow-[0_12px_36px_rgba(0,0,0,0.35)]"
          >
            <div className="space-y-1">
              <h3 className="text-xl font-semibold text-white">
                Request Transfer or Group Inquiry
              </h3>
              <p className="text-xs text-[#94A0B2]">
                Arrange Kabale / Entebbe transfers, Bwindi trekking hampers, or executive highland retreats.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Your Name
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Full name"
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D99B3B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D99B3B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Inquiry Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) =>
                    setTopic(
                      e.target.value as
                        | 'reservations'
                        | 'airport-transfer'
                        | 'events-retreat'
                        | 'general'
                    )
                  }
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D99B3B]"
                >
                  <option value="airport-transfer">Airport / Safari Transfer</option>
                  <option value="reservations">Suite Availability</option>
                  <option value="events-retreat">Executive Retreat</option>
                  <option value="general">General Question</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                Message
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your arrival time, preferred pick-up point, or bespoke retreat requirements..."
                className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B7688] focus:outline-none focus:border-[#D99B3B]"
              />
            </div>

            {inquiryError && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3.5 py-2.5">
                {inquiryError}
              </p>
            )}

            {inquirySent && (
              <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3.5 py-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Your inquiry has been logged with the Burambira Heights concierge desk.
                </span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sendingInquiry}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>{sendingInquiry ? 'Sending...' : 'Send Concierge Inquiry'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
