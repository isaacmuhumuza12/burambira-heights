import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Clock01Icon,
  Coffee01Icon,
  Compass01Icon,
  MountainIcon,
  Shield02Icon,
  Sun02Icon,
} from '@hugeicons/core-free-icons';
import {
  BREAKFAST_PLANS,
  OWNER_PROFILE,
  PROPERTY_PHOTOS,
  formatUgx,
  formatUsd,
} from '../data/hotelData';

interface DiningAndOwnerSectionProps {
  onOpenBookingWithBreakfast: (planId: 'highland-included' | 'private-terrace' | 'sunrise-basket') => void;
}

export function DiningAndOwnerSection({
  onOpenBookingWithBreakfast,
}: DiningAndOwnerSectionProps) {
  const [diningImgErr, setDiningImgErr] = useState(false);
  const [estateImgErr, setEstateImgErr] = useState(false);

  return (
    <>
      {/* Breakfast & Dining Section */}
      <section id="dining" className="py-20 sm:py-24 border-t border-white/15 bg-[#090B0E]/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 rounded-xl overflow-hidden border border-white/15 bg-[#11151B]/60 backdrop-blur-xl aspect-[4/3] lg:aspect-auto lg:min-h-[380px] shadow-[0_12px_36px_rgba(0,0,0,0.35)] flex flex-col">
              {!diningImgErr ? (
                <>
                  <div className="flex-1 min-h-0 overflow-hidden bg-[#090B0E]">
                    <img
                      src={PROPERTY_PHOTOS.fireplace.src}
                      alt={PROPERTY_PHOTOS.fireplace.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setDiningImgErr(true)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="px-4 py-2 bg-[#090B0E]/75 backdrop-blur-md border-t border-white/15 flex items-center justify-between gap-2 text-[11px] text-[#B8C0CC] shrink-0">
                    <span className="truncate">{PROPERTY_PHOTOS.fireplace.caption}</span>
                    <span className="text-[#D99B3B] shrink-0">Hearth Lounge</span>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
                  <HugeiconsIcon
                    icon={Coffee01Icon}
                    size={36}
                    strokeWidth={1.6}
                    className="text-[#D99B3B]"
                  />
                  <p className="font-['Outfit'] text-lg font-medium text-white">
                    Highland Morning Table
                  </p>
                  <p className="text-sm text-[#A3ABB8] max-w-xs">
                    Single-origin Kigezi coffee and farm-to-table breakfast served daily.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
              <div className="space-y-3">
                <p className="text-xs font-medium tracking-wider text-[#D99B3B]">
                  02. Culinary & Breakfast Offerings
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white [text-wrap:balance]">
                  Kigezi Harvest Mornings Above the Mist
                </h2>
                <p className="text-base text-[#A3ABB8] leading-relaxed">
                  Every stay at Burambira Heights includes our signature farm-to-table Highland Table Breakfast, harvested daily from neighboring Kabale growers and paired with small-batch Ugandan Arabica pour-over coffee.
                </p>
              </div>

              <div className="divide-y divide-white/10 border-t border-b border-white/10">
                {BREAKFAST_PLANS.map((plan) => (
                  <div key={plan.id} className="py-5 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-lg font-semibold text-white">
                        {plan.title}
                      </h3>
                      <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                        <span className="text-[#A3ABB8] inline-flex items-center gap-1">
                          <HugeiconsIcon
                            icon={Clock01Icon}
                            size={14}
                            strokeWidth={1.75}
                            className="text-[#D99B3B]"
                          />
                          {plan.serviceWindow}
                        </span>
                        <span className="text-[#D99B3B] font-semibold">
                          {plan.priceAddonUsd === 0
                            ? 'Included'
                            : `+${formatUgx(plan.priceAddonUsd)} (${formatUsd(plan.priceAddonUsd)}) / stay`}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-[#B8C0CC] leading-relaxed">
                      {plan.description}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-[#94A0B2]">
                        {plan.highlights[0]}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenBookingWithBreakfast(plan.id)}
                        className="text-xs font-semibold text-[#D99B3B] hover:text-[#E8AD4E] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
                      >
                        Book with this plan
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Owner & Vision Section */}
      <section id="heritage" className="py-20 sm:py-24 border-t border-white/15 bg-[#090B0E]/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-7 bg-[#11151B]/55 backdrop-blur-xl border border-white/15 rounded-xl p-7 sm:p-9 flex flex-col justify-between space-y-8 shadow-[0_12px_36px_rgba(0,0,0,0.3)]">
              <div className="space-y-4">
                <p className="text-xs font-medium tracking-wider text-[#D99B3B]">
                  03. Founder & Stewardship
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white [text-wrap:balance]">
                  Personal Hospitality Led by {OWNER_PROFILE.name}
                </h2>
                <p className="text-sm text-[#A3ABB8]">
                  {OWNER_PROFILE.role} · Burambira, Kabale District
                </p>
              </div>

              <blockquote className="py-5 border-y border-white/15 text-lg sm:text-xl text-[#F2F4F7] leading-relaxed font-['Outfit']">
                “{OWNER_PROFILE.quote}”
              </blockquote>

              <p className="text-base text-[#C2C9D4] leading-relaxed">
                {OWNER_PROFILE.bio}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
                {OWNER_PROFILE.commitments.map((item, idx) => {
                  const itemIcon =
                    idx === 0 ? Sun02Icon : idx === 1 ? Compass01Icon : Shield02Icon;
                  return (
                    <div key={item.label} className="space-y-2">
                      <HugeiconsIcon
                        icon={itemIcon}
                        size={20}
                        strokeWidth={1.75}
                        className="text-[#D99B3B]"
                      />
                      <h3 className="text-sm font-semibold text-white">
                        {item.label}
                      </h3>
                      <p className="text-xs text-[#B8C0CC] leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl overflow-hidden border border-white/15 bg-[#11151B]/60 backdrop-blur-xl aspect-[4/3] lg:aspect-auto lg:min-h-[420px] shadow-[0_12px_36px_rgba(0,0,0,0.35)] flex flex-col">
              {!estateImgErr ? (
                <>
                  <div className="flex-1 min-h-0 overflow-hidden bg-[#090B0E]">
                    <img
                      src={PROPERTY_PHOTOS.exterior.src}
                      alt={PROPERTY_PHOTOS.exterior.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setEstateImgErr(true)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="px-4 py-2 bg-[#090B0E]/75 backdrop-blur-md border-t border-white/15 flex items-center justify-between gap-2 text-[11px] text-[#B8C0CC] shrink-0">
                    <span className="truncate">{PROPERTY_PHOTOS.exterior.caption}</span>
                    <span className="text-[#D99B3B] shrink-0">Burambira, Kabale</span>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-2">
                  <HugeiconsIcon
                    icon={MountainIcon}
                    size={32}
                    strokeWidth={1.6}
                    className="text-[#D99B3B]"
                  />
                  <p className="font-['Outfit'] text-xl font-semibold text-white">
                    {OWNER_PROFILE.name}
                  </p>
                  <p className="text-sm text-[#A3ABB8]">{OWNER_PROFILE.role}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
