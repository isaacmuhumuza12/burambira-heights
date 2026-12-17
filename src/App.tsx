import { type ReactNode, useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { ArrowRight, Calendar, Users } from 'lucide-react';
import { BookingModal } from './components/BookingModal';
import { DiningAndOwnerSection } from './components/DiningAndOwnerSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoogleMapsShowcase } from './components/GoogleMapsShowcase';
import { GooglePlacePhoto } from './components/GooglePlacePhoto';
import { LocationSection } from './components/LocationSection';
import { Navbar } from './components/Navbar';
import { ReservationsPortal } from './components/ReservationsPortal';
import { SuitesSection } from './components/SuitesSection';
import {
  HOTEL_CONTACT,
  SUITES,
  addDaysIso,
  getTodayIso,
  type BookingRecord,
  type BreakfastPlanId,
  type RoomHoldRecord,
  type SuiteOption,
} from './data/hotelData';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import {
  useGoogleMapsPlace,
  type LiveGooglePlaceInfo,
} from './hooks/useGoogleMapsPlace';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const MAPS_LIBRARIES: ('marker' | 'routes' | 'places')[] = [
  'marker',
  'routes',
  'places',
];

interface AppContentProps {
  placeInfo: LiveGooglePlaceInfo | null;
  placeLoading: boolean;
  placeError: string | null;
  onSearchPlace: (queryText?: string) => void;
  hasMapsApiKey: boolean;
}

function MapsPlaceBridge({
  children,
}: {
  children: (state: ReturnType<typeof useGoogleMapsPlace>) => ReactNode;
}) {
  const placeState = useGoogleMapsPlace();
  return <>{children(placeState)}</>;
}

function AppContent({
  placeInfo,
  placeLoading,
  placeError,
  onSearchPlace,
  hasMapsApiKey,
}: AppContentProps) {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [roomHolds, setRoomHolds] = useState<RoomHoldRecord[]>([]);
  const [holdsLoading, setHoldsLoading] = useState(true);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const todayIso = getTodayIso();
  const [checkIn, setCheckIn] = useState(() => addDaysIso(todayIso, 2));
  const [checkOut, setCheckOut] = useState(() => addDaysIso(todayIso, 4));
  const [guestsCount, setGuestsCount] = useState(2);

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedSuite, setSelectedSuite] = useState<SuiteOption>(SUITES[0]);
  const [selectedBreakfast, setSelectedBreakfast] =
    useState<BreakfastPlanId>('highland-included');
  const [currency, setCurrency] = useState<'UGX' | 'USD'>('UGX');
  const [backdropErr, setBackdropErr] = useState(false);

  const photos = placeInfo?.photos ?? [];
  const heroPhoto = photos[0] ?? null;
  const backdropPhoto = photos.length > 1 ? photos[1] : photos[0] ?? null;

  useEffect(() => {
    setBackdropErr(false);
  }, [backdropPhoto?.uri]);

  // Case A: Google Maps Demo Key quota warning listener
  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  // Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Public non-PII room availability holds listener
  useEffect(() => {
    const holdsPath = 'room_holds';
    const holdsQuery = query(
      collection(db, holdsPath),
      where('status', '==', 'confirmed'),
      limit(100)
    );
    const unsubscribe = onSnapshot(
      holdsQuery,
      (snapshot) => {
        const items: RoomHoldRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            bookingId: String(d.bookingId || docSnap.id),
            roomId: d.roomId,
            checkIn: String(d.checkIn || ''),
            checkOut: String(d.checkOut || ''),
            unitsBooked: Number(d.unitsBooked || 1),
            status: d.status === 'cancelled' ? 'cancelled' : 'confirmed',
          };
        });
        setRoomHolds(items);
        setHoldsLoading(false);
      },
      (error) => {
        setHoldsLoading(false);
        handleFirestoreError(error, OperationType.LIST, holdsPath);
      }
    );
    return unsubscribe;
  }, []);

  // Authenticated user's private reservations listener
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) {
      setBookings([]);
      setBookingsLoading(false);
      return;
    }

    setBookingsLoading(true);
    const bookingsPath = 'bookings';
    const userBookingsQuery = query(
      collection(db, bookingsPath),
      where('userId', '==', uid),
      limit(25)
    );

    const unsubscribe = onSnapshot(
      userBookingsQuery,
      (snapshot) => {
        const items: BookingRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(d.userId || ''),
            confirmationCode: String(d.confirmationCode || docSnap.id),
            roomId: d.roomId,
            roomName: String(d.roomName || ''),
            guestName: String(d.guestName || ''),
            guestEmail: String(d.guestEmail || ''),
            guestPhone: String(d.guestPhone || ''),
            checkIn: String(d.checkIn || ''),
            checkOut: String(d.checkOut || ''),
            nights: Number(d.nights || 1),
            guestsCount: Number(d.guestsCount || 1),
            unitsBooked: Number(d.unitsBooked || 1),
            breakfastPlan: d.breakfastPlan || 'highland-included',
            specialRequests: String(d.specialRequests || ''),
            paymentMethod: d.paymentMethod || 'card',
            paymentStatus: d.paymentStatus || 'paid',
            paymentReference: String(d.paymentReference || ''),
            totalUsd: Number(d.totalUsd || 0),
            status: d.status === 'cancelled' ? 'cancelled' : 'confirmed',
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });
        items.sort((a, b) => (a.checkIn < b.checkIn ? 1 : -1));
        setBookings(items);
        setBookingsLoading(false);
      },
      (error) => {
        setBookingsLoading(false);
        handleFirestoreError(error, OperationType.LIST, bookingsPath);
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  function openBookingForSuite(
    suite: SuiteOption = SUITES[0],
    breakfast: BreakfastPlanId = 'highland-included'
  ) {
    setSelectedSuite(suite);
    setSelectedBreakfast(breakfast);
    setBookingModalOpen(true);
  }

  function handleScrollToSuites(e: React.FormEvent) {
    e.preventDefault();
    const el = document.getElementById('suites');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  const backdropAttr = backdropPhoto?.attributions[0];

  return (
    <div id="top" className="relative min-h-screen bg-[#090B0E] text-[#F2F4F7]">
      {/* Fixed atmospheric backdrop from live Google Maps photography */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {backdropPhoto && !backdropErr && (
          <img
            src={backdropPhoto.uri}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBackdropErr(true)}
            className="w-full h-full object-cover scale-105 opacity-40"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#090B0E]/75 via-[#090B0E]/60 to-[#090B0E]/85 backdrop-blur-[2px]" />
      </div>

      <div className="relative z-10">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Navbar onOpenBooking={() => openBookingForSuite(SUITES[0])} />

        <main>
        {/* Hero Section */}
        <section className="relative">
          <div className="relative min-h-[76vh] sm:min-h-[82vh] flex items-end overflow-hidden">
            <GooglePlacePhoto
              photo={heroPhoto}
              loading={placeLoading}
              alt={`${placeInfo?.displayName || 'Burabira Heights'} terraced hillside sanctuary in Kabale District, Uganda`}
              className="absolute inset-0"
              imgClassName="w-full h-full object-cover"
              attributionPlacement="overlay"
              fallback={
                <div className="w-full h-full bg-gradient-to-br from-[#161B24] via-[#0E1218] to-[#090B0E]" />
              }
            />

            {/* Measured contrast scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#090B0E] via-[#090B0E]/55 to-[#090B0E]/20 pointer-events-none" />

            <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-14 pt-28">
              <div className="max-w-3xl space-y-5">
                <p className="text-xs sm:text-sm font-medium text-[#D99B3B] tracking-wide">
                  Burambira, Kabale District · Kigezi Highlands, Uganda
                </p>

                <h1 className="text-[clamp(2.25rem,4.5vw,4rem)] font-semibold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
                  Architectural Calm Above the Kabale Mist
                </h1>

                <p className="text-base sm:text-lg text-[#D3DAE3] max-w-2xl leading-relaxed">
                  Burambira Heights pairs cantilevered volcanic-stone suites, solar-heated comfort, and morning Kigezi harvests with seamless instant reservations—personally stewarded by founder Joseph Kahirimbanyi.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => openBookingForSuite(SUITES[0])}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                  >
                    <span>Reserve Your Suite</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <a
                    href="#google-maps-profile"
                    className="text-sm font-medium text-white hover:text-[#D99B3B] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
                  >
                    Google Maps Photos & Reviews
                  </a>

                  <a
                    href="#location"
                    className="text-sm font-medium text-[#B8C0CC] hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
                  >
                    Explore Kabale Map & Directions
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width Glassmorphic Availability & Quick-Book Bar */}
          <div className="bg-[#0D1015]/60 backdrop-blur-xl border-y border-white/15">
            <form
              onSubmit={handleScrollToSuites}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
            >
              <div>
                <label
                  htmlFor="hero-checkin"
                  className="block text-xs font-medium text-[#A3ABB8] mb-1.5"
                >
                  Check-in Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#D99B3B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="hero-checkin"
                    type="date"
                    min={todayIso}
                    value={checkIn}
                    onChange={(e) => {
                      const nextIn = e.target.value;
                      setCheckIn(nextIn);
                      if (nextIn >= checkOut) {
                        setCheckOut(addDaysIso(nextIn, 1));
                      }
                    }}
                    className="w-full bg-[#090B0E] border border-white/15 rounded-lg pl-9 pr-3 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="hero-checkout"
                  className="block text-xs font-medium text-[#A3ABB8] mb-1.5"
                >
                  Check-out Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#D99B3B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="hero-checkout"
                    type="date"
                    min={addDaysIso(checkIn || todayIso, 1)}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full bg-[#090B0E] border border-white/15 rounded-lg pl-9 pr-3 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="hero-guests"
                  className="block text-xs font-medium text-[#A3ABB8] mb-1.5"
                >
                  Guests
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-[#D99B3B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="hero-guests"
                    value={guestsCount}
                    onChange={(e) => setGuestsCount(Number(e.target.value))}
                    className="w-full bg-[#090B0E] border border-white/15 rounded-lg pl-9 pr-3 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                  >
                    {[1, 2, 3, 4, 5, 6].map((g) => (
                      <option key={g} value={g}>
                        {g} {g === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full px-5 py-2.5 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors whitespace-nowrap min-h-[42px]"
              >
                Check Live Availability
              </button>
            </form>
          </div>
        </section>

        <SuitesSection
          checkIn={checkIn}
          checkOut={checkOut}
          guestsCount={guestsCount}
          roomHolds={roomHolds}
          holdsLoading={holdsLoading}
          photos={photos}
          photosLoading={placeLoading}
          placeName={placeInfo?.displayName}
          currency={currency}
          onCurrencyChange={setCurrency}
          onSelectSuite={(suite) => openBookingForSuite(suite)}
        />

        <DiningAndOwnerSection
          photos={photos}
          photosLoading={placeLoading}
          placeName={placeInfo?.displayName}
          onOpenBookingWithBreakfast={(planId) =>
            openBookingForSuite(SUITES[0], planId)
          }
        />

        <ReservationsPortal
          user={user}
          authReady={authReady}
          bookings={bookings}
          loading={bookingsLoading}
          onOpenNewBooking={() => openBookingForSuite(SUITES[0])}
        />

        <GoogleMapsShowcase
          placeInfo={placeInfo}
          loading={placeLoading}
          error={placeError}
          onSearchQuery={onSearchPlace}
        />

        <LocationSection
          user={user}
          placeInfo={placeInfo}
          hasMapsApiKey={hasMapsApiKey}
        />
      </main>

      {/* Quiet Glassmorphic Footer */}
      <footer className="border-t border-white/15 bg-[#07090B]/70 backdrop-blur-xl py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="font-['Outfit'] text-base font-semibold text-white">
              Burambira Heights
            </div>
            <p className="text-xs text-[#A3ABB8]">
              {placeInfo?.formattedAddress ||
                `${HOTEL_CONTACT.addressLine1} · ${HOTEL_CONTACT.addressLine2}`}{' '}
              · Owned by Joseph Kahirimbanyi
              {backdropAttr?.displayName ? (
                <>
                  {' '}
                  · Ambient backdrop via Google Maps ({backdropAttr.displayName})
                </>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#C2C9D4]">
            <a href="#suites" className="hover:text-white">Suites</a>
            <a href="#dining" className="hover:text-white">Breakfast</a>
            <a href="#heritage" className="hover:text-white">Founder</a>
            <a href="#reservations" className="hover:text-white">Reservations</a>
            <a href="#google-maps-profile" className="hover:text-white">Maps Gallery</a>
            <a href="#location" className="hover:text-white">Directions</a>
          </div>
        </div>
      </footer>

      <BookingModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        user={user}
        initialSuite={selectedSuite}
        initialBreakfastPlan={selectedBreakfast}
        initialCheckIn={checkIn}
        initialCheckOut={checkOut}
        initialGuests={guestsCount}
        roomHolds={roomHolds}
        onBookingConfirmed={() => {}}
      />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      {MAPS_API_KEY ? (
        <APIProvider
          apiKey={MAPS_API_KEY}
          language="en"
          region="UG"
          libraries={MAPS_LIBRARIES}
        >
          <MapsPlaceBridge>
            {({ placeInfo, loading, error, searchPlace }) => (
              <AppContent
                placeInfo={placeInfo}
                placeLoading={loading}
                placeError={error}
                onSearchPlace={searchPlace}
                hasMapsApiKey={true}
              />
            )}
          </MapsPlaceBridge>
        </APIProvider>
      ) : (
        <AppContent
          placeInfo={null}
          placeLoading={false}
          placeError="Google Maps API key not configured."
          onSearchPlace={() => {}}
          hasMapsApiKey={false}
        />
      )}
    </ErrorBoundary>
  );
}
