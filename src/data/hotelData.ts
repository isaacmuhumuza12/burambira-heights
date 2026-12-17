export type RoomId =
  | 'highland-sky-suite'
  | 'kigezi-ridge-villa'
  | 'crater-garden-room'
  | 'horizon-studio-loft';

export type RoomCategory = 'all' | 'panoramic' | 'garden-villa';

export type BreakfastPlanId =
  | 'highland-included'
  | 'private-terrace'
  | 'sunrise-basket';

export type PaymentMethodId =
  | 'card'
  | 'mtn-momo'
  | 'airtel-money'
  | 'pay-on-arrival';

export interface SuiteOption {
  id: RoomId;
  name: string;
  category: 'panoramic' | 'garden-villa';
  tagline: string;
  description: string;
  priceUsd: number;
  totalUnits: number;
  maxGuests: number;
  sizeSqm: number;
  bedConfig: string;
  elevationView: string;
  amenities: string[];
  breakfastSummary: string;
}

export interface BreakfastOption {
  id: BreakfastPlanId;
  title: string;
  priceAddonUsd: number;
  serviceWindow: string;
  description: string;
  highlights: string[];
}

export interface RoomHoldRecord {
  id: string;
  bookingId: string;
  roomId: RoomId;
  checkIn: string;
  checkOut: string;
  unitsBooked: number;
  status: 'confirmed' | 'cancelled';
}

export interface BookingRecord {
  id: string;
  userId: string;
  confirmationCode: string;
  roomId: RoomId;
  roomName: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guestsCount: number;
  unitsBooked: number;
  breakfastPlan: BreakfastPlanId;
  specialRequests: string;
  paymentMethod: PaymentMethodId;
  paymentStatus: 'paid' | 'authorized' | 'pending_arrival';
  paymentReference: string;
  totalUsd: number;
  status: 'confirmed' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const USD_TO_UGX = 3720;

export interface PropertyGalleryItem {
  id: string;
  src: string;
  title: string;
  caption: string;
  alt: string;
}

export const PROPERTY_PHOTOS = {
  highlandView: {
    id: 'highlandView',
    src: '/assets/aistudio/cool_view_36f28f4a.jpg',
    title: 'Kigezi Ridge & Eucalyptus Overlook',
    caption: 'Manicured highland hedges framing terraced Kabale hills & eucalyptus forest',
    alt: 'Panoramic Kabale terraced hillside and eucalyptus trees seen across the manicured garden hedge at Burambira Heights',
  },
  exterior: {
    id: 'exterior',
    src: '/assets/aistudio/All_view_ca6d976f.jpg',
    title: 'Exterior Grounds & Stone Masonry',
    caption: '1970s Kahirimbanyi hillside residence, lawns & eucalyptus forest',
    alt: 'Burambira Heights exterior residence with natural stone masonry, green lawn, and tall eucalyptus trees in Kabale District',
  },
  mainLounge: {
    id: 'mainLounge',
    src: '/assets/aistudio/Room1_68fe547d.jpg',
    title: 'Main Living & Media Lounge',
    caption: 'Woven basket pendant lighting, smart TV & handcrafted Ugandan timber seating',
    alt: 'Burambira Heights living lounge with wall-mounted smart screen, woven pendant lamp, and solid timber armchairs',
  },
  craftLounge: {
    id: 'craftLounge',
    src: '/assets/aistudio/heights_8c3920ba.jpg',
    title: 'Craft Study & Conversation Alcove',
    caption: 'Printed artisan lampshade, hardwood tables & handwoven floor rug',
    alt: 'Burambira Heights conversation alcove featuring an artisan patterned standing lamp, carved wooden tables, and colorful print chair',
  },
  bedroom: {
    id: 'bedroom',
    src: '/assets/aistudio/room2_e58d9735.jpg',
    title: 'Four-Poster Highland Suite',
    caption: 'Carved wooden canopy bed overlooking terraced Kigezi hills',
    alt: 'Bright Burambira Heights guest bedroom featuring a carved four-poster bed with white canopy and hillside window views',
  },
  secondSuite: {
    id: 'secondSuite',
    src: '/assets/aistudio/bed_2d673604.jpg',
    title: 'Garden Wing Guest Bedroom',
    caption: 'Warm hardwood bedframe, brass bedside lamp & private wardrobe',
    alt: 'Warmly lit guest bedroom at Burambira Heights with timber bedframe, patterned quilt, and bedside reading lamp',
  },
  fireplace: {
    id: 'fireplace',
    src: '/assets/aistudio/fire_96c7a631.jpg',
    title: 'Evening Hearth & Lounge',
    caption: 'Wood-stocked brick fireplace and carved timber seating',
    alt: 'Warm wood-burning fireplace inside the Burambira Heights lounge with timber chairs and woven table',
  },
} as const;

export const PROPERTY_GALLERY: PropertyGalleryItem[] = [
  PROPERTY_PHOTOS.highlandView,
  PROPERTY_PHOTOS.exterior,
  PROPERTY_PHOTOS.mainLounge,
  PROPERTY_PHOTOS.craftLounge,
  PROPERTY_PHOTOS.bedroom,
  PROPERTY_PHOTOS.secondSuite,
  PROPERTY_PHOTOS.fireplace,
];

export const SUITES: SuiteOption[] = [
  {
    id: 'highland-sky-suite',
    name: 'Highland Sky Suite',
    category: 'panoramic',
    tagline: 'Cantilevered glass pavilion suspended above the Kigezi mist',
    description:
      'Floor-to-ceiling acoustic glazing frames sweeping terraced hillsides from sunrise to dusk. Equipped with radiant heated basalt floors, automated blackout louvers, and a private panoramic balcony.',
    priceUsd: 260,
    totalUnits: 4,
    maxGuests: 2,
    sizeSqm: 68,
    bedConfig: '1 King Platform Bed',
    elevationView: 'West Terrace & Mist Valley',
    amenities: [
      'Keyless biometric & mobile entry',
      'Solar-thermal radiant floor heating',
      'Acoustic triple-pane panoramic glass',
      'Gigabit fiber & Starlink mesh Wi-Fi',
      'Kigezi single-origin pour-over bar',
      'Rainfall basalt stone wet-room',
    ],
    breakfastSummary: 'Highland Table Breakfast included daily',
  },
  {
    id: 'kigezi-ridge-villa',
    name: 'Kigezi Ridge Villa',
    category: 'garden-villa',
    tagline: 'Sculptural timber sanctuary with recessed lounge & soaking tub',
    description:
      'Crafted from locally sourced Ugandan hardwood and volcanic stone, this two-zone ridge residence pairs a sunken fireplace lounge with a deep stone soaking bath overlooking Kabale ridges.',
    priceUsd: 340,
    totalUnits: 3,
    maxGuests: 4,
    sizeSqm: 94,
    bedConfig: '1 King + Convertible Daybed',
    elevationView: 'South Ridge & Crater Horizon',
    amenities: [
      'Private cantilevered ridge deck',
      'Volcanic stone deep soaking tub',
      'Smart climate & circadian lighting',
      'Dedicated workspace with USB-C dock',
      'Curated Ugandan tea & espresso station',
      'Complimentary evening hearth service',
    ],
    breakfastSummary: 'Highland Table or Private Terrace Breakfast',
  },
  {
    id: 'crater-garden-room',
    name: 'Crater Garden Sanctuary',
    category: 'garden-villa',
    tagline: 'Ground-level basalt terrace opening into highland botanicals',
    description:
      'Designed for tranquil restoration, sliding glass doors open directly onto a private stone patio bordered by indigenous ferns, lavender, and terraced garden walkways.',
    priceUsd: 195,
    totalUnits: 5,
    maxGuests: 2,
    sizeSqm: 52,
    bedConfig: '1 Queen or Twin Organic Linen',
    elevationView: 'Botanical Courtyard & Terraces',
    amenities: [
      'Private basalt garden terrace',
      'Zero-glare architectural night lighting',
      'High-speed Wi-Fi & smart casting',
      'Organic cotton highland robes',
      'Heated towel rails & rain shower',
      'In-room herbal infusion kit',
    ],
    breakfastSummary: 'Highland Table Breakfast included daily',
  },
  {
    id: 'horizon-studio-loft',
    name: 'Horizon Studio Loft',
    category: 'panoramic',
    tagline: 'Compact architectural retreat built for solo explorers & couples',
    description:
      'An upper-level smart studio uniting clean geometric stonework, integrated charging surfaces, and an elevated telescope-ready window alcove facing the eastern morning sun.',
    priceUsd: 165,
    totalUnits: 4,
    maxGuests: 2,
    sizeSqm: 44,
    bedConfig: '1 Queen Architectural Bed',
    elevationView: 'Eastern Sunrise Ridge',
    amenities: [
      'Smart glass privacy dimming',
      'Integrated Qi wireless desk console',
      'Ergonomic reading alcove',
      'Filtered mountain spring water tap',
      'Starlink-backed workspace Wi-Fi',
      'Express mobile check-in ready',
    ],
    breakfastSummary: 'Highland Table Breakfast included daily',
  },
];

export const BREAKFAST_PLANS: BreakfastOption[] = [
  {
    id: 'highland-included',
    title: 'Highland Table Breakfast',
    priceAddonUsd: 0,
    serviceWindow: '06:30 – 10:30 EAT',
    description:
      'Served inside our glass-walled dining pavilion overlooking the Kabale valley mist. Complimentary with every reservation.',
    highlights: [
      'Single-origin Kigezi Arabica pour-over & spiced Ugandan chai',
      'Fresh Kabale highland passionfruit, mango, and tree tomato',
      'Warm millet croissants, sourdough toast, and wild forest honey',
      'Made-to-order free-range eggs, avocado, and roasted plantain',
    ],
  },
  {
    id: 'private-terrace',
    title: 'Private Terrace Sunrise Service',
    priceAddonUsd: 18,
    serviceWindow: '06:45 – 10:00 EAT',
    description:
      'Delivered quietly to your suite balcony on heated slate trays with a dedicated copper pour-over carafe.',
    highlights: [
      'Everything from the Highland Table served in-suite',
      'Artisanal Kigezi goat cheese & herb omelet selection',
      'Warm cinnamon rolls & freshly pressed pineapple-ginger juice',
    ],
  },
  {
    id: 'sunrise-basket',
    title: "Early-Dawn Trekker's Dispatch",
    priceAddonUsd: 14,
    serviceWindow: '05:00 – 06:15 EAT',
    description:
      'Prepared for guests departing early for Bwindi Impenetrable Forest, Lake Bunyonyi, or Mgahinga excursions.',
    highlights: [
      'Insulated thermal flask of fresh Kigezi roast coffee',
      'Savory egg-and-avocado brioche wraps & roasted macadamia nuts',
      'Fresh highland fruit, dark chocolate, and trail hydration pack',
    ],
  },
];

export const OWNER_PROFILE = {
  name: 'Joseph Kahirimbanyi',
  role: 'Founder & Proprietor, Burambira Heights',
  quote:
    'Burambira taught us that true hospitality honors both memory and horizon—preserving our family hillside overlooking the eucalyptus forest while welcoming travelers with quiet, dependable warmth.',
  bio:
    'Rooted in the Kahirimbanyi family estate originally built in the 1970s in Burambira Village, Kabale District, Joseph Kahirimbanyi and his family transformed this serene eucalyptus-lined hillside into Burambira Heights (also known locally as Burabira Heights). Overlooking sweeping Kigezi rolling hills just ten minutes from Lake Bunyonyi, the sanctuary pairs manicured gardens, wood-stocked evening hearth comfort, and bird-watching calm with solar-heated architecture, high-speed connectivity, and attentive personal stewardship.',
  commitments: [
    {
      label: '1970s Kigezi Heritage',
      detail: 'Evolved from the historic Kahirimbanyi family hillside compound in Burambira Village',
    },
    {
      label: 'Eucalyptus & Mist Setting',
      detail: 'Elevated compound overlooking eucalyptus forest, birdlife, and Lake Bunyonyi ridge',
    },
    {
      label: 'Personal Stewardship',
      detail: 'Direct owner oversight on guest arrivals, evening fireplace service, and excursions',
    },
  ],
};

export const HOTEL_CONTACT = {
  hotelName: 'Burambira Heights',
  addressLine1: 'Plot 14, Burambira Ridge Road',
  addressLine2: 'Burambira, Kabale District, Southwestern Uganda',
  coordinates: { lat: -1.2585, lng: 29.9742 },
  phone: '+256 772 480 912',
  altPhone: '+256 704 318 450',
  email: 'concierge@burambiraheights.ug',
  checkInTime: '14:00 EAT',
  checkOutTime: '11:00 EAT',
};

export interface RegionalLandmark {
  id: string;
  name: string;
  category: string;
  distanceLabel: string;
  driveTimeLabel: string;
  position: { lat: number; lng: number };
  description: string;
}

export const REGIONAL_LANDMARKS: RegionalLandmark[] = [
  {
    id: 'kabale-town',
    name: 'Kabale Town Center',
    category: 'Regional Hub',
    distanceLabel: '4.8 km',
    driveTimeLabel: '12 min drive',
    position: { lat: -1.2486, lng: 29.9899 },
    description: 'Central Kabale markets, banking, and Mbarara–Katuna highway access.',
  },
  {
    id: 'lake-bunyonyi',
    name: 'Lake Bunyonyi Overlook',
    category: 'Natural Landmark',
    distanceLabel: '7.4 km',
    driveTimeLabel: '18 min drive',
    position: { lat: -1.2815, lng: 29.9218 },
    description: 'Scenic island boat launches and terraced ridge viewpoints.',
  },
  {
    id: 'kabale-airstrip',
    name: 'Kabale District Helipad & Transfer Corridor',
    category: 'Aviation Corridor',
    distanceLabel: '6.2 km',
    driveTimeLabel: '15 min drive',
    position: { lat: -1.2361, lng: 29.9612 },
    description: 'Charter arrival point connecting to Entebbe and Kisoro.',
  },
  {
    id: 'bwindi-corridor',
    name: 'Bwindi Ruhija Route Junction',
    category: 'Safari Gateway',
    distanceLabel: '11.5 km',
    driveTimeLabel: '22 min drive',
    position: { lat: -1.1964, lng: 29.9082 },
    description: 'Direct highland road toward Ruhija Gorilla Trekking Sector.',
  },
];

export function formatDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatDateIso(dt);
}

export function getTodayIso(): string {
  return formatDateIso(new Date());
}

export function calculateNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn}T00:00:00`).getTime();
  const end = new Date(`${checkOut}T00:00:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function getRemainingUnits(
  suite: SuiteOption,
  holds: RoomHoldRecord[],
  checkIn: string,
  checkOut: string
): number {
  if (!checkIn || !checkOut || checkOut <= checkIn) {
    return suite.totalUnits;
  }
  const booked = holds
    .filter(
      (h) =>
        h.roomId === suite.id &&
        h.status === 'confirmed' &&
        datesOverlap(checkIn, checkOut, h.checkIn, h.checkOut)
    )
    .reduce((sum, h) => sum + (h.unitsBooked || 1), 0);
  return Math.max(0, suite.totalUnits - booked);
}

export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function formatUgx(usdAmount: number): string {
  const ugx = Math.round(usdAmount * USD_TO_UGX);
  return `UGX ${ugx.toLocaleString('en-US')}`;
}
