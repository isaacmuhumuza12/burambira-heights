import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  BedDoubleIcon,
  Calendar03Icon,
  Cancel01Icon,
  Coffee01Icon,
  Location01Icon,
  Menu01Icon,
  MountainIcon,
} from '@hugeicons/core-free-icons';

interface NavbarProps {
  onOpenBooking: () => void;
}

const NAV_LINKS = [
  { href: '#suites', label: 'Suites', icon: BedDoubleIcon },
  { href: '#dining', label: 'Dining', icon: Coffee01Icon },
  { href: '#heritage', label: 'Heritage', icon: MountainIcon },
  { href: '#location', label: 'Location', icon: Location01Icon },
  { href: '#reservations', label: 'Reservations', icon: Calendar03Icon },
];

export function Navbar({ onOpenBooking }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#090B0E]/65 backdrop-blur-xl border-b border-white/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          className="font-['Outfit'] text-lg sm:text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B3B] rounded"
        >
          Burambira Heights
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#B8C0CC]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B3B] rounded"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenBooking}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B3B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090B0E]"
          >
            Book Stay
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/15 bg-[#11151B]/60 backdrop-blur-md text-[#F2F4F7] hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B3B]"
          >
            <HugeiconsIcon
              icon={mobileOpen ? Cancel01Icon : Menu01Icon}
              size={20}
              strokeWidth={1.75}
            />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/15 bg-[#0D1015]/90 backdrop-blur-xl px-4 py-4 space-y-1.5">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 py-2.5 px-3 text-sm font-medium text-[#D3DAE3] hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <HugeiconsIcon
                icon={item.icon}
                size={18}
                strokeWidth={1.75}
                className="text-[#D99B3B] shrink-0"
              />
              <span>{item.label}</span>
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenBooking();
            }}
            className="w-full mt-2 px-4 py-2.5 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors"
          >
            Book Stay
          </button>
        </div>
      )}
    </header>
  );
}
