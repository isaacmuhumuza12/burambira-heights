import { useState } from 'react';
import { ArrowRight, Check, BedDouble, Maximize2, Users, Sparkles } from 'lucide-react';
import {
  PROPERTY_PHOTOS,
  SUITES,
  type RoomCategory,
  type RoomHoldRecord,
  type SuiteOption,
  formatUgx,
  formatUsd,
  getRemainingUnits,
} from '../data/hotelData';

interface SuitesSectionProps {
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  roomHolds: RoomHoldRecord[];
  holdsLoading: boolean;
  currency: 'UGX' | 'USD';
  onCurrencyChange: (currency: 'UGX' | 'USD') => void;
  onSelectSuite: (suite: SuiteOption) => void;
}

function HorizonLoftBlueprintVisual() {
  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#131822] via-[#0E131A] to-[#090B0E] flex flex-col justify-between p-6 overflow-hidden">
      <div className="flex items-center justify-between text-xs text-[#A3ABB8] font-mono">
        <span>ARCHITECTURAL ELEVATION · KABALE</span>
        <span className="tabular-nums">HIGHLAND RIDGE</span>
      </div>

      <svg
        viewBox="0 0 360 190"
        className="w-full h-auto my-2 text-[#D99B3B]"
        aria-label="Suite architectural floorplan schematic"
      >
        <defs>
          <pattern id="gridLoft" width="18" height="18" patternUnits="userSpaceOnUse">
            <path
              d="M 18 0 L 0 0 0 18"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>
        <rect x="10" y="10" width="340" height="170" rx="6" fill="url(#gridLoft)" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
        <rect x="24" y="24" width="312" height="28" fill="rgba(217,155,59,0.08)" stroke="currentColor" strokeOpacity="0.45" strokeDasharray="4 3" />
        <text x="180" y="42" textAnchor="middle" fill="rgba(242,244,247,0.75)" fontSize="9" fontFamily="JetBrains Mono, monospace">
          EAST SUNRISE GLAZING · 180° KIGEZI HORIZON
        </text>
        <rect x="34" y="72" width="118" height="88" rx="4" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.28)" />
        <rect x="48" y="84" width="90" height="58" rx="3" fill="rgba(217,155,59,0.12)" stroke="currentColor" strokeOpacity="0.55" />
        <text x="93" y="116" textAnchor="middle" fill="#F2F4F7" fontSize="9" fontFamily="Outfit, sans-serif">
          Queen Platform
        </text>
        <rect x="168" y="72" width="84" height="44" rx="3" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.22)" />
        <text x="210" y="98" textAnchor="middle" fill="#B8C0CC" fontSize="8.5" fontFamily="Plus Jakarta Sans, sans-serif">
          Work Alcove
        </text>
        <rect x="264" y="72" width="66" height="88" rx="3" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.22)" />
        <circle cx="297" cy="108" r="14" fill="none" stroke="currentColor" strokeOpacity="0.5" />
        <text x="297" y="144" textAnchor="middle" fill="#B8C0CC" fontSize="8.5" fontFamily="Plus Jakarta Sans, sans-serif">
          Wet-Room
        </text>
      </svg>

      <div className="flex items-center justify-between text-xs text-[#94A0B2]">
        <span>Smart Glass Privacy · Acoustic Basalt</span>
        <span className="font-mono tabular-nums text-[#D99B3B]">1,980m ASL</span>
      </div>
    </div>
  );
}

function SuitePropertyPhoto({
  src,
  alt,
  caption,
}: {
  src: string;
  alt: string;
  caption: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return <HorizonLoftBlueprintVisual />;
  }

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex-1 min-h-0 overflow-hidden bg-[#090B0E]">
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="px-4 py-2 bg-[#090B0E]/75 backdrop-blur-md border-t border-white/15 flex items-center justify-between gap-2 text-[11px] text-[#B8C0CC] shrink-0">
        <span className="truncate">{caption}</span>
        <span className="text-[#D99B3B] shrink-0">Burambira Heights</span>
      </div>
    </div>
  );
}

export function SuitesSection({
  checkIn,
  checkOut,
  guestsCount,
  roomHolds,
  holdsLoading,
  currency,
  onCurrencyChange,
  onSelectSuite,
}: SuitesSectionProps) {
  const [category, setCategory] = useState<RoomCategory>('all');

  const filteredSuites = SUITES.filter((suite) => {
    if (category === 'all') return true;
    return suite.category === category;
  });

  return (
    <section
      id="suites"
      className="py-20 sm:py-24 border-t border-white/15 bg-[#090B0E]/40 backdrop-blur-[2px]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium tracking-wider text-[#D99B3B]">
              01. Architectural Accommodations
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white [text-wrap:balance]">
              Highland Suites Built for Quiet Restoration
            </h2>
            <p className="text-base text-[#C2C9D4] leading-relaxed">
              Every residence pairs Kabale volcanic stone and timber craft with solar-heated floors, acoustic glazing, and panoramic views across Burambira.
            </p>
          </div>

          {/* Interactive Filter & Currency Controls */}
          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <div
              role="group"
              aria-label="Display currency"
              className="inline-flex items-center gap-1 p-1 bg-[#11151B]/65 backdrop-blur-xl border border-white/15 rounded-lg"
            >
              {(['UGX', 'USD'] as const).map((code) => {
                const active = currency === code;
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onCurrencyChange(code)}
                    className={`px-3 py-2 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                      active
                        ? 'bg-[#D99B3B] text-[#090B0E] font-semibold'
                        : 'text-[#C2C9D4] hover:text-white'
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>

            <div
              role="tablist"
              aria-label="Filter suite categories"
              className="inline-flex items-center gap-1 p-1 bg-[#11151B]/65 backdrop-blur-xl border border-white/15 rounded-lg"
            >
              {[
                { id: 'all' as const, label: 'All Suites' },
                { id: 'panoramic' as const, label: 'Panoramic' },
                { id: 'garden-villa' as const, label: 'Garden & Villa' },
              ].map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(tab.id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                      active
                        ? 'bg-[#D99B3B] text-[#090B0E] font-semibold'
                        : 'text-[#C2C9D4] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {filteredSuites.map((suite) => {
            const suiteMediaMap = {
              'highland-sky-suite': PROPERTY_PHOTOS.bedroom,
              'kigezi-ridge-villa': PROPERTY_PHOTOS.mainLounge,
              'crater-garden-room': PROPERTY_PHOTOS.secondSuite,
              'horizon-studio-loft': PROPERTY_PHOTOS.craftLounge,
            } as const;
            const suiteMedia = suiteMediaMap[suite.id];
            const remaining = getRemainingUnits(suite, roomHolds, checkIn, checkOut);
            const exceedsCapacity = guestsCount > suite.maxGuests;
            const isAvailable = remaining > 0;

            return (
              <article
                key={suite.id}
                className="group bg-[#11151B]/60 backdrop-blur-xl border border-white/15 rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-white/30 shadow-[0_12px_36px_rgba(0,0,0,0.35)]"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#0D1015]/70 border-b border-white/15">
                    <SuitePropertyPhoto
                      src={suiteMedia.src}
                      alt={`${suite.name} — ${suiteMedia.alt}`}
                      caption={suite.elevationView}
                    />
                  </div>

                  <div className="p-6 sm:p-7 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                          {suite.name}
                        </h3>
                        <p className="text-sm text-[#B8C0CC]">{suite.tagline}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums">
                          {currency === 'UGX'
                            ? formatUgx(suite.priceUsd)
                            : formatUsd(suite.priceUsd)}
                          <span className="text-xs font-sans font-normal text-[#A3ABB8]">
                            {' '}
                            / night
                          </span>
                        </div>
                        <div className="font-mono text-xs text-[#D99B3B] tabular-nums">
                          {currency === 'UGX'
                            ? `≈ ${formatUsd(suite.priceUsd)} USD`
                            : formatUgx(suite.priceUsd)}
                        </div>
                      </div>
                    </div>

                    {/* Unboxed inline metadata with typographic separators */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#B8C0CC] pt-1 border-t border-white/10">
                      <span className="inline-flex items-center gap-1.5">
                        <Maximize2 className="w-3.5 h-3.5 text-[#D99B3B]" />
                        <span className="tabular-nums">{suite.sizeSqm} m²</span>
                      </span>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <BedDouble className="w-3.5 h-3.5 text-[#D99B3B]" />
                        <span>{suite.bedConfig}</span>
                      </span>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#D99B3B]" />
                        <span className="tabular-nums">Up to {suite.maxGuests} guests</span>
                      </span>
                    </div>

                    <p className="text-sm text-[#B8C0CC] leading-relaxed">
                      {suite.description}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {suite.amenities.slice(0, 6).map((amenity) => (
                        <div
                          key={amenity}
                          className="flex items-start gap-2 text-xs text-[#D3DAE3]"
                        >
                          <Check className="w-3.5 h-3.5 text-[#D99B3B] shrink-0 mt-0.5" />
                          <span>{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-6 sm:px-7 py-4 bg-[#090B0E]/60 backdrop-blur-md border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="text-xs font-medium text-[#D3DAE3]">
                      {holdsLoading
                        ? 'Checking live availability...'
                        : isAvailable
                          ? `${remaining} of ${suite.totalUnits} suites open for selected dates`
                          : 'Booked out for selected dates'}
                    </div>
                    <div className="text-xs text-[#94A0B2] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-[#D99B3B]" />
                      <span>{suite.breakfastSummary}</span>
                    </div>
                    {exceedsCapacity && (
                      <div className="text-xs text-amber-300">
                        Max {suite.maxGuests} guests per unit — reserve 2 units or select Ridge Villa
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => onSelectSuite(suite)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px] ${
                      isAvailable
                        ? 'bg-[#D99B3B] text-[#090B0E] hover:bg-[#E8AD4E]'
                        : 'bg-white/10 text-[#94A0B2] cursor-not-allowed'
                    }`}
                  >
                    <span>{isAvailable ? 'Select & Book' : 'Unavailable'}</span>
                    {isAvailable && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
