export type AssetCategoryId =
  | 'all'
  | 'logos'
  | 'favicons'
  | 'banners'
  | 'login-backgrounds'
  | 'email-assets'
  | 'ui-icons'
  | 'document-assets'
  | 'other-assets';

export type AssetStatus = 'Active' | 'Inactive';

export type AssetUsage =
  | 'Header / Nav'
  | 'Login Portal'
  | 'Email Templates'
  | 'Dashboard'
  | 'Documents'
  | 'Marketing';

export interface CustomAssetItem {
  id: string;
  name: string;
  format: string;
  width: number;
  height: number;
  fileSize: string;
  categoryId: Exclude<AssetCategoryId, 'all'>;
  categoryLabel: string;
  usage: AssetUsage;
  status: AssetStatus;
  tags: string[];
  previewUrl: string;
  previewBg?: 'light' | 'dark' | 'gradient' | 'neutral';
  updatedAt: string;
  uploadedBy: string;
}

export interface AssetCategoryMeta {
  id: AssetCategoryId;
  label: string;
  tagLabel: string;
}

export const ASSET_CATEGORIES: AssetCategoryMeta[] = [
  { id: 'all', label: 'All Assets', tagLabel: 'All' },
  { id: 'logos', label: 'Logos', tagLabel: 'Logo' },
  { id: 'favicons', label: 'Favicons / App Icons', tagLabel: 'Favicon' },
  { id: 'banners', label: 'Banners / Sliders', tagLabel: 'Banner' },
  { id: 'login-backgrounds', label: 'Login Backgrounds', tagLabel: 'Login Background' },
  { id: 'email-assets', label: 'Email Assets', tagLabel: 'Email Asset' },
  { id: 'ui-icons', label: 'UI Icons / SVG', tagLabel: 'UI Icon' },
  { id: 'document-assets', label: 'Document Assets', tagLabel: 'Document Asset' },
  { id: 'other-assets', label: 'Other Assets', tagLabel: 'Other Asset' },
];

export const ASSET_USAGE_OPTIONS: AssetUsage[] = [
  'Header / Nav',
  'Login Portal',
  'Email Templates',
  'Dashboard',
  'Documents',
  'Marketing',
];

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const INITIAL_CUSTOM_ASSETS: CustomAssetItem[] = [
  {
    id: 'asset-1',
    name: 'logo-light.png',
    format: 'PNG',
    width: 300,
    height: 80,
    fileSize: '42 KB',
    categoryId: 'logos',
    categoryLabel: 'Logo',
    usage: 'Header / Nav',
    status: 'Active',
    tags: ['logo', 'light', 'brand', 'header'],
    previewBg: 'light',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 90">
        <rect width="300" height="90" rx="10" fill="#ffffff"/>
        <g transform="translate(34, 18)">
          <path d="M10 46V12h16c8.5 0 14 4.8 14 11.8S34.5 35.5 26 35.5h-8.5v10.5H10z" fill="none" stroke="#db2777" stroke-width="4" stroke-linejoin="round"/>
          <path d="M16 46V17.5h10c5.2 0 8.5 2.7 8.5 6.3s-3.3 6.3-8.5 6.3h-4.5" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linejoin="round"/>
          <line x1="16" y1="30.1" x2="16" y2="46" stroke="#db2777" stroke-width="3"/>
        </g>
        <text x="90" y="56" font-family="Inter, system-ui, sans-serif" font-size="33" font-weight="700" letter-spacing="-0.6" fill="#0f172a">Pegatto</text>
        <circle cx="218" cy="34" r="3.2" fill="none" stroke="#0f172a" stroke-width="1.4"/>
      </svg>`
    ),
    updatedAt: '2026-12-01',
    uploadedBy: 'Super Admin',
  },
  {
    id: 'asset-2',
    name: 'logo-dark.png',
    format: 'PNG',
    width: 300,
    height: 80,
    fileSize: '44 KB',
    categoryId: 'logos',
    categoryLabel: 'Logo',
    usage: 'Header / Nav',
    status: 'Active',
    tags: ['logo', 'dark', 'sidebar', 'brand'],
    previewBg: 'dark',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 90">
        <rect width="300" height="90" rx="12" fill="#070b24"/>
        <g transform="translate(36, 20)">
          <path d="M14 38V11h14c7 0 11.5 3.8 11.5 9.5S35 30 28 30h-7v8h-7z" fill="none" stroke="#ec4899" stroke-width="3.4" stroke-linejoin="round"/>
          <path d="M18 38V15h9.5c4.5 0 7.5 2.3 7.5 5.6S32 26.2 27.5 26.2H21" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linejoin="round"/>
        </g>
        <text x="92" y="55" font-family="Inter, system-ui, sans-serif" font-size="31" font-weight="700" letter-spacing="-0.5" fill="#ffffff">Pegatto</text>
        <circle cx="212" cy="34" r="3" fill="none" stroke="#facc15" stroke-width="1.3"/>
      </svg>`
    ),
    updatedAt: '2026-12-01',
    uploadedBy: 'Super Admin',
  },
  {
    id: 'asset-3',
    name: 'favicon.ico',
    format: 'ICO',
    width: 32,
    height: 32,
    fileSize: '12 KB',
    categoryId: 'favicons',
    categoryLabel: 'Favicon',
    usage: 'Header / Nav',
    status: 'Active',
    tags: ['favicon', 'icon', 'browser', 'app'],
    previewBg: 'light',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
        <rect x="8" y="8" width="72" height="72" rx="18" fill="#070b24"/>
        <g transform="translate(20, 17)">
          <path d="M8 44V10h16c8.5 0 14 4.8 14 11.8S32.5 33.5 24 33.5h-8.5v10.5H8z" fill="none" stroke="#ec4899" stroke-width="4.2" stroke-linejoin="round"/>
          <path d="M14 44V15.5h10c5.2 0 8.5 2.7 8.5 6.3s-3.3 6.3-8.5 6.3h-4.5" fill="none" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
        </g>
      </svg>`
    ),
    updatedAt: '2026-11-28',
    uploadedBy: 'Super Admin',
  },
  {
    id: 'asset-4',
    name: 'login-bg.jpg',
    format: 'JPG',
    width: 1920,
    height: 1080,
    fileSize: '420 KB',
    categoryId: 'login-backgrounds',
    categoryLabel: 'Login Background',
    usage: 'Login Portal',
    status: 'Active',
    tags: ['login', 'background', 'gradient', 'wave'],
    previewBg: 'gradient',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140">
        <defs>
          <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#3b0764"/>
            <stop offset="45%" stop-color="#6222cc"/>
            <stop offset="100%" stop-color="#9333ea"/>
          </linearGradient>
          <linearGradient id="w1" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#c084fc" stop-opacity="0.15"/>
            <stop offset="50%" stop-color="#e879f9" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#a855f7" stop-opacity="0.2"/>
          </linearGradient>
        </defs>
        <rect width="320" height="140" rx="10" fill="url(#g1)"/>
        <path d="M0 95 C 80 40, 170 115, 320 55 L 320 140 L 0 140 Z" fill="url(#w1)"/>
        <path d="M0 112 C 95 65, 200 125, 320 82 L 320 140 L 0 140 Z" fill="#d946ef" opacity="0.22"/>
        <path d="M0 78 C 110 110, 210 35, 320 72" fill="none" stroke="#f0abfc" stroke-width="1.8" opacity="0.5"/>
      </svg>`
    ),
    updatedAt: '2026-11-25',
    uploadedBy: 'Design Team',
  },
  {
    id: 'asset-5',
    name: 'banner-education.jpg',
    format: 'JPG',
    width: 1600,
    height: 600,
    fileSize: '285 KB',
    categoryId: 'banners',
    categoryLabel: 'Banner',
    usage: 'Marketing',
    status: 'Active',
    tags: ['banner', 'education', 'crm', 'promo'],
    previewBg: 'gradient',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120">
        <defs>
          <linearGradient id="g2" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#3b0764"/>
            <stop offset="100%" stop-color="#6222cc"/>
          </linearGradient>
        </defs>
        <rect width="320" height="120" rx="8" fill="url(#g2)"/>
        <text x="16" y="48" font-family="Inter, sans-serif" font-size="13" font-weight="700" fill="#ffffff">Never Miss a Lead.</text>
        <text x="16" y="66" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="#e9d5ff">Never Miss an Opportunity.</text>
        <g transform="translate(205, 18) rotate(-5)">
          <rect x="0" y="0" width="96" height="68" rx="6" fill="#0f172a"/>
          <rect x="4" y="4" width="88" height="60" rx="4" fill="#ffffff"/>
          <rect x="10" y="10" width="32" height="5" rx="2" fill="#e2e8f0"/>
          <path d="M12 52 L28 38 L42 44 L62 24 L82 30" fill="none" stroke="#7c3aed" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M12 52 L28 38 L42 44 L62 24 L82 30 L82 56 L12 56 Z" fill="#a855f7" opacity="0.2"/>
        </g>
        <path d="M192 92 L308 86 L316 96 L186 100 Z" fill="#cbd5e1"/>
      </svg>`
    ),
    updatedAt: '2026-11-22',
    uploadedBy: 'Marketing Ops',
  },
  {
    id: 'asset-6',
    name: 'banner-it.jpg',
    format: 'JPG',
    width: 1600,
    height: 600,
    fileSize: '310 KB',
    categoryId: 'banners',
    categoryLabel: 'Banner',
    usage: 'Marketing',
    status: 'Active',
    tags: ['banner', 'it', 'project', 'delivery'],
    previewBg: 'gradient',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120">
        <defs>
          <linearGradient id="g3" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#0b2870"/>
            <stop offset="100%" stop-color="#1574fe"/>
          </linearGradient>
        </defs>
        <rect width="320" height="120" rx="8" fill="url(#g3)"/>
        <text x="16" y="38" font-family="Inter, sans-serif" font-size="16" font-weight="700" fill="#ffffff">Pegatto IT</text>
        <text x="16" y="60" font-family="Inter, sans-serif" font-size="11" font-weight="500" fill="#dbeafe">Project to Delivery.</text>
        <text x="16" y="76" font-family="Inter, sans-serif" font-size="11" font-weight="500" fill="#dbeafe">All in One.</text>
        <g transform="translate(205, 18) rotate(-5)">
          <rect x="0" y="0" width="96" height="68" rx="6" fill="#0f172a"/>
          <rect x="4" y="4" width="88" height="60" rx="4" fill="#ffffff"/>
          <rect x="10" y="12" width="76" height="10" rx="3" fill="#1574fe"/>
          <rect x="10" y="28" width="46" height="9" rx="3" fill="#60a5fa"/>
          <rect x="10" y="43" width="62" height="9" rx="3" fill="#bfdbfe"/>
        </g>
        <path d="M192 92 L308 86 L316 96 L186 100 Z" fill="#cbd5e1"/>
      </svg>`
    ),
    updatedAt: '2026-11-20',
    uploadedBy: 'Marketing Ops',
  },
  {
    id: 'asset-7',
    name: 'email-header.png',
    format: 'PNG',
    width: 800,
    height: 200,
    fileSize: '96 KB',
    categoryId: 'email-assets',
    categoryLabel: 'Email Asset',
    usage: 'Email Templates',
    status: 'Active',
    tags: ['email', 'header', 'template', 'branding'],
    previewBg: 'light',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 110">
        <rect width="320" height="110" rx="10" fill="#ffffff"/>
        <path d="M120 110 C 190 45, 255 75, 320 30 L 320 110 Z" fill="#a855f7" opacity="0.24"/>
        <path d="M150 110 C 215 65, 275 85, 320 55 L 320 110 Z" fill="#7c3aed" opacity="0.18"/>
        <g transform="translate(36, 26)">
          <path d="M6 26V4h11c5.5 0 9 3 9 7.5S22.5 19 17 19h-5.5v7H6z" fill="none" stroke="#ec4899" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M9.5 26V7.5h7c3.5 0 5.8 1.8 5.8 4.4S20 16.3 16.5 16.3H12" fill="none" stroke="#6222cc" stroke-width="2" stroke-linejoin="round"/>
        </g>
        <text x="72" y="48" font-family="Inter, sans-serif" font-size="22" font-weight="700" fill="#0f172a">Pegatto</text>
      </svg>`
    ),
    updatedAt: '2026-11-18',
    uploadedBy: 'Super Admin',
  },
  {
    id: 'asset-8',
    name: 'module-icons.svg',
    format: 'SVG',
    width: 512,
    height: 128,
    fileSize: '18 KB',
    categoryId: 'ui-icons',
    categoryLabel: 'UI Icon',
    usage: 'Dashboard',
    status: 'Active',
    tags: ['svg', 'icons', 'modules', 'ui'],
    previewBg: 'light',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 96">
        <rect width="320" height="96" rx="10" fill="#f8fafc"/>
        <!-- Icon 1: Education Cap -->
        <rect x="22" y="22" width="52" height="52" rx="14" fill="#6222cc"/>
        <path d="M48 36 L64 43 L48 50 L32 43 Z" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M38 46 V54 C38 56.5 42.5 58.5 48 58.5 C53.5 58.5 58 56.5 58 54 V46" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
        <!-- Icon 2: People / Users -->
        <rect x="96" y="22" width="52" height="52" rx="14" fill="#6222cc"/>
        <circle cx="118" cy="42" r="4.5" fill="none" stroke="#ffffff" stroke-width="2.2"/>
        <circle cx="128" cy="44" r="3.5" fill="none" stroke="#ffffff" stroke-width="2"/>
        <path d="M110 58 C110 52.5 113.5 50 118 50 C122.5 50 126 52.5 126 58" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M126 58 C126 54 128.5 52 132 52 C134.5 52 136 54 136 58" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
        <!-- Icon 3: Retail / Store -->
        <rect x="170" y="22" width="52" height="52" rx="14" fill="#6222cc"/>
        <path d="M184 44 L187 36 H205 L208 44" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M184 44 C184 46.5 186.5 48 189 48 C191.5 48 193 46.5 193 44 C193 46.5 195 48 197.5 48 C200 48 201.5 46.5 201.5 44 C201.5 46.5 203.5 48 205.5 48 C207.5 48 208 46.5 208 44" fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
        <path d="M186 48 V59 H206 V48" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- Icon 4: Real Estate / Building -->
        <rect x="244" y="22" width="52" height="52" rx="14" fill="#6222cc"/>
        <rect x="256" y="36" width="16" height="23" rx="1.5" fill="none" stroke="#ffffff" stroke-width="2.2"/>
        <path d="M272 44 H282 V59 H272" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="261" y1="42" x2="263" y2="42" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="266" y1="42" x2="268" y2="42" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="261" y1="48" x2="263" y2="48" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="266" y1="48" x2="268" y2="48" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`
    ),
    updatedAt: '2026-11-15',
    uploadedBy: 'Design Team',
  },
  {
    id: 'asset-9',
    name: 'invoice-watermark.png',
    format: 'PNG',
    width: 600,
    height: 600,
    fileSize: '64 KB',
    categoryId: 'document-assets',
    categoryLabel: 'Document Asset',
    usage: 'Documents',
    status: 'Active',
    tags: ['invoice', 'watermark', 'pdf', 'document'],
    previewBg: 'light',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
        <rect width="160" height="120" rx="8" fill="#f8fafc"/>
        <rect x="44" y="16" width="72" height="88" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <line x1="56" y1="34" x2="104" y2="34" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
        <line x1="56" y1="48" x2="96" y2="48" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
        <line x1="56" y1="62" x2="100" y2="62" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
        <rect x="56" y="76" width="32" height="12" rx="4" fill="#6222cc" opacity="0.25"/>
      </svg>`
    ),
    updatedAt: '2026-11-12',
    uploadedBy: 'Finance Ops',
  },
  {
    id: 'asset-10',
    name: 'app-icon-512.png',
    format: 'PNG',
    width: 512,
    height: 512,
    fileSize: '115 KB',
    categoryId: 'favicons',
    categoryLabel: 'Favicon',
    usage: 'Login Portal',
    status: 'Active',
    tags: ['app-icon', 'pwa', 'mobile', '512'],
    previewBg: 'light',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <rect x="20" y="20" width="80" height="80" rx="22" fill="#6222cc"/>
        <text x="45" y="74" font-family="Inter, sans-serif" font-size="44" font-weight="700" fill="#ffffff">P</text>
      </svg>`
    ),
    updatedAt: '2026-11-10',
    uploadedBy: 'Design Team',
  },
  {
    id: 'asset-11',
    name: 'empty-state-illustration.svg',
    format: 'SVG',
    width: 400,
    height: 300,
    fileSize: '24 KB',
    categoryId: 'other-assets',
    categoryLabel: 'Other Asset',
    usage: 'Dashboard',
    status: 'Inactive',
    tags: ['illustration', 'empty-state', 'svg'],
    previewBg: 'light',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120">
        <rect width="200" height="120" rx="8" fill="#f8fafc"/>
        <circle cx="100" cy="56" r="30" fill="#ede9fe"/>
        <rect x="82" y="42" width="36" height="28" rx="4" fill="#6222cc" opacity="0.8"/>
        <line x1="70" y1="96" x2="130" y2="96" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    ),
    updatedAt: '2026-11-04',
    uploadedBy: 'Design Team',
  },
  {
    id: 'asset-12',
    name: 'email-footer-badge.png',
    format: 'PNG',
    width: 400,
    height: 100,
    fileSize: '38 KB',
    categoryId: 'email-assets',
    categoryLabel: 'Email Asset',
    usage: 'Email Templates',
    status: 'Active',
    tags: ['email', 'footer', 'badge'],
    previewBg: 'light',
    previewUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 80">
        <rect width="240" height="80" rx="8" fill="#f1f5f9"/>
        <rect x="24" y="24" width="192" height="32" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
        <circle cx="44" cy="40" r="8" fill="#6222cc"/>
        <text x="62" y="44" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="#334155">Powered by Pegatto Cloud</text>
      </svg>`
    ),
    updatedAt: '2026-11-01',
    uploadedBy: 'Super Admin',
  },
];
