import type {
  AvatarConfig,
  AvatarGender,
  BlazerStyleId,
  HairStyleId,
  PantsStyleId,
  ShirtStyleId,
  ShoesStyleId,
} from '@/lib/types';

export type ClothWeaveType =
  | 'pique'
  | 'cashmere'
  | 'silk-twill'
  | 'denim'
  | 'tweed'
  | 'nylon'
  | 'leather'
  | 'knit';

export interface StyleOption<T extends string> {
  id: T;
  label: string;
  detail: string;
  gender?: AvatarGender;
}

export const HAIR_STYLE_OPTIONS: StyleOption<HairStyleId>[] = [
  // Male 6 Styles
  { id: 'taper-fade', label: 'Textured Taper Fade', detail: 'Sharp temple fade & natural top', gender: 'male' },
  { id: 'curtain-flow', label: 'Curtain Flow', detail: 'Center-parted relaxed drape', gender: 'male' },
  { id: 'side-part', label: 'Classic Side-Part', detail: 'Tailored heritage sweep', gender: 'male' },
  { id: 'wolf-cut', label: 'Modern Wolf Cut', detail: 'Layered crown & nape flow', gender: 'male' },
  { id: 'buzz-cut', label: 'Crisp Buzz Cut', detail: 'Minimal sculpted trim', gender: 'male' },
  { id: 'wavy-volume', label: 'Wavy Medium Volume', detail: 'Full relaxed crown curls', gender: 'male' },
  // Female 6 Styles
  { id: 'layered-waves', label: 'Long Layered Waves', detail: 'Soft cascading temple volume', gender: 'female' },
  { id: 'high-ponytail', label: 'Sleek High Ponytail', detail: 'Elevated tied back drape', gender: 'female' },
  { id: 'silk-ribbon', label: 'Half-Up Silk Ribbon', detail: 'Champagne ribbon crown tie', gender: 'female' },
  { id: 'curtain-bob', label: 'Curtain Bangs Bob', detail: 'Chin-length framed cut', gender: 'female' },
  { id: 'low-bun', label: 'Low Architectural Bun', detail: 'Polished studio chignon', gender: 'female' },
  { id: 'voluminous-curls', label: 'Voluminous Curls', detail: 'Rich textured halo curls', gender: 'female' },
];

/**
 * Skin tones, applied as a tint over the character's skin texture so the cast can look like
 * the students who use it. Light leaves the texture as it is.
 */
export const SKIN_TONE_SWATCHES = [
  { id: 'light', label: 'Light', hex: '#FFFFFF' },
  { id: 'wheatish', label: 'Wheatish', hex: '#EECBA8' },
  { id: 'medium', label: 'Medium', hex: '#D6A57D' },
  { id: 'brown', label: 'Brown', hex: '#B07A52' },
  { id: 'deep', label: 'Deep', hex: '#845838' },
] as const;

export const HAIR_COLOR_SWATCHES = [
  { id: 'espresso', label: 'Obsidian Espresso', hex: '#1B1817' },
  { id: 'walnut', label: 'Dark Walnut', hex: '#3B261C' },
  { id: 'chestnut', label: 'Warm Chestnut', hex: '#68442E' },
  { id: 'honey', label: 'Honey Roast', hex: '#9A6C44' },
  { id: 'ash', label: 'Ash Charcoal', hex: '#52555E' },
] as const;

export const SHIRT_STYLE_OPTIONS: StyleOption<ShirtStyleId>[] = [
  { id: 'boxy-tee', label: 'Boxy Heavy-Cotton Tee', detail: 'Dropped shoulder 280gsm drape' },
  { id: 'knitted-polo', label: 'Knitted Polo Collar', detail: 'Open knit collar & fine placket' },
  { id: 'oxford-button', label: 'Crisp Oxford Button-Down', detail: 'Tailored point collar & cuff' },
  { id: 'mock-neck', label: 'Mock-Neck Cashmere Knit', detail: 'Elevated ribbed neckline' },
  { id: 'rugby-stripe', label: 'Relaxed Striped Rugby Knit', detail: 'Heritage horizontal stripe band' },
];

export const BLAZER_STYLE_OPTIONS: StyleOption<BlazerStyleId>[] = [
  { id: 'none', label: 'Clean Shirt Only', detail: 'Light minimalist single-layer top' },
  { id: 'double-breasted', label: 'Double-Breasted Blazer', detail: 'Structured peak lapels & horn buttons' },
  { id: 'tweed-jacket', label: 'Bouclé Tweed Jacket', detail: 'Boxy braided trim & patch pockets' },
  { id: 'varsity-bomber', label: 'Varsity / Bomber Jacket', detail: 'Contrast raglan sleeves & ribbed cuffs' },
  { id: 're-nylon-overshirt', label: 'Re-Nylon Boxy Overshirt', detail: 'Chest utility pockets & enamel emblem' },
  { id: 'long-overcoat', label: 'Tailored Long Overcoat', detail: 'Mid-thigh draped architectural coat' },
];

export const PANTS_STYLE_OPTIONS: StyleOption<PantsStyleId>[] = [
  { id: 'pleated-wide', label: 'Wide-Leg Pleated Trousers', detail: 'Relaxed full-length double pleats' },
  { id: 'selvedge-denim', label: 'Baggy Japanese Selvedge', detail: 'Wide-leg rolled raw cuff denim' },
  { id: 'baggy-cargo', label: 'Relaxed Utility Cargo', detail: 'Baggy drape with bellows side pockets' },
  { id: 'draped-cashmere', label: 'Draped Cashmere Trousers', detail: 'Ultra-soft wide relaxed lounge cut' },
];

export const SHOES_STYLE_OPTIONS: StyleOption<ShoesStyleId>[] = [
  { id: 'chunky-sneakers', label: 'Chunky Luxury Sneakers', detail: 'Sculpted platform cup sole' },
  { id: 'penny-loafers', label: 'Polished Penny Loafers', detail: 'Hand-stitched leather saddle strap' },
  { id: 'chelsea-boots', label: 'Suede Chelsea Boots', detail: 'Matte ankle shaft with elastic gore' },
  { id: 'court-trainers', label: 'Leather Court Trainers', detail: 'Minimalist low-profile sole & heel tab' },
];

export const FABRIC_WEAVE_OPTIONS: { id: ClothWeaveType; label: string }[] = [
  { id: 'pique', label: 'Cotton Piqué' },
  { id: 'cashmere', label: 'Brushed Cashmere' },
  { id: 'tweed', label: 'Bouclé Tweed' },
  { id: 'denim', label: 'Selvedge Denim' },
  { id: 'silk-twill', label: 'Matte Gabardine' },
  { id: 'nylon', label: 'Re-Nylon Weave' },
  { id: 'knit', label: 'Merino Rib Knit' },
  { id: 'leather', label: 'Soft Calfskin' },
];

export const ATELIER_COLOR_SWATCHES = [
  { label: 'Oatmeal', hex: '#E7DCC6' },
  { label: 'Charcoal', hex: '#353B45' },
  { label: 'Oxford Navy', hex: '#283F6E' },
  { label: 'Espresso', hex: '#5E4234' },
  { label: 'Sandstone', hex: '#C5B196' },
  { label: 'Sage Pine', hex: '#2F5242' },
  { label: 'Claret', hex: '#6E2A36' },
  { label: 'Slate Mist', hex: '#5F6D80' },
  { label: 'Ivory', hex: '#EFECE6' },
  { label: 'Obsidian', hex: '#23262E' },
] as const;

export interface LuxuryOutfitSpec {
  id: string;
  brand: string;
  title: string;
  maleSilhouette: string;
  femaleSilhouette: string;
  fabric: ClothWeaveType;
  fabricLabel: string;
  shirtStyleId: ShirtStyleId;
  blazerStyleId: BlazerStyleId;
  pantsStyleId: PantsStyleId;
  shoesStyleId: ShoesStyleId;
  defaultHairMale: HairStyleId;
  defaultHairFemale: HairStyleId;
  topHex: string;
  shirtHex: string;
  trimHex: string;
  bottomHex: string;
  footwearHex: string;
  roughness: number;
  metalness: number;
  hasFullTop: true;
  hasFullBottom: true;
  hasFootwear: true;
  coverage: 'modest-campus';
}

export interface LuxuryPerfumeSpec {
  id: string;
  brand: string;
  name: string;
  notes: string;
  shimmerHex: string;
}

const BANNED_IMMODEST_TERMS = [
  'nude',
  'naked',
  'shirtless',
  'topless',
  'underwear',
  'lingerie',
  'bikini',
  'swimsuit',
  'crop-top',
  'micro-mini',
  'sheer',
];

/**
 * Enforces strict compulsory modesty & decency across all campus outfits:
 * full opaque top + trendy baggy wide-leg trousers/cargos/denim + sneakers/loafers.
 */
export function isOutfitCompulsoryDecent(outfit: LuxuryOutfitSpec): boolean {
  if (!outfit.hasFullTop || !outfit.hasFullBottom || !outfit.hasFootwear) {
    return false;
  }
  if (outfit.coverage !== 'modest-campus') {
    return false;
  }
  const combined =
    `${outfit.brand} ${outfit.title} ${outfit.maleSilhouette} ${outfit.femaleSilhouette}`.toLowerCase();
  return !BANNED_IMMODEST_TERMS.some((term) => combined.includes(term));
}

export const LUXURY_OUTFITS: LuxuryOutfitSpec[] = [
  {
    id: 'ralph-lauren',
    brand: 'Campus Prep',
    title: 'Boxy Polo Knit & Wide Pleated Cargo',
    maleSilhouette: 'Oatmeal cotton piqué boxy polo + coordinated charcoal wide-leg pleated cargos & court sneakers',
    femaleSilhouette: 'Oatmeal knitted polo sweater + relaxed wide-leg pleated trousers & cream court sneakers',
    fabric: 'pique',
    fabricLabel: 'Matte Cotton Piqué',
    shirtStyleId: 'knitted-polo',
    blazerStyleId: 'none',
    pantsStyleId: 'baggy-cargo',
    shoesStyleId: 'court-trainers',
    defaultHairMale: 'taper-fade',
    defaultHairFemale: 'layered-waves',
    topHex: '#E7DCC6',
    shirtHex: '#E7DCC6',
    trimHex: '#2B3442',
    bottomHex: '#353B45',
    footwearHex: '#EAE5DC',
    roughness: 0.88,
    metalness: 0.01,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
  {
    id: 'loro-piana',
    brand: 'Soft Cashmere',
    title: 'Brushed Cashmere Knit & Wide Wool',
    maleSilhouette: 'Champagne brushed cashmere mock-neck + draped wide-leg taupe wool trousers & suede boots',
    femaleSilhouette: 'Warm oat cashmere mock-neck + relaxed wide-leg draped wool trousers & suede loafers',
    fabric: 'cashmere',
    fabricLabel: 'Brushed Cashmere',
    shirtStyleId: 'mock-neck',
    blazerStyleId: 'none',
    pantsStyleId: 'draped-cashmere',
    shoesStyleId: 'penny-loafers',
    defaultHairMale: 'curtain-flow',
    defaultHairFemale: 'low-bun',
    topHex: '#DFD4C4',
    shirtHex: '#DFD4C4',
    trimHex: '#8E785D',
    bottomHex: '#4E463F',
    footwearHex: '#59483B',
    roughness: 0.93,
    metalness: 0.0,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
  {
    id: 'hermes',
    brand: 'Saddle & Silk',
    title: 'Cognac Atelier Overshirt & Sand Cargos',
    maleSilhouette: 'Warm espresso-cognac twill overshirt over crisp tee + wide-leg sand cargos & sneakers',
    femaleSilhouette: 'Modest structured cognac twill overshirt + wide-leg sand tailored trousers & court sneakers',
    fabric: 'silk-twill',
    fabricLabel: 'Matte Cotton Twill',
    shirtStyleId: 'boxy-tee',
    blazerStyleId: 're-nylon-overshirt',
    pantsStyleId: 'baggy-cargo',
    shoesStyleId: 'chelsea-boots',
    defaultHairMale: 'side-part',
    defaultHairFemale: 'silk-ribbon',
    topHex: '#5E4234',
    shirtHex: '#EFECE6',
    trimHex: '#D97706',
    bottomHex: '#C5B196',
    footwearHex: '#463326',
    roughness: 0.85,
    metalness: 0.02,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
  {
    id: 'louis-vuitton',
    brand: 'Weekend Travel',
    title: 'Varsity Jacket & Baggy Selvedge Denim',
    maleSilhouette: 'Cobalt-navy boxy varsity jacket over cream tee + baggy wide-leg selvedge denim & trainers',
    femaleSilhouette: 'Cream-cobalt varsity jacket over mock-neck + baggy selvedge denim & chunky trainers',
    fabric: 'denim',
    fabricLabel: 'Matte Wool & Denim',
    shirtStyleId: 'boxy-tee',
    blazerStyleId: 'varsity-bomber',
    pantsStyleId: 'selvedge-denim',
    shoesStyleId: 'chunky-sneakers',
    defaultHairMale: 'wavy-volume',
    defaultHairFemale: 'high-ponytail',
    topHex: '#283F6E',
    shirtHex: '#EFECE6',
    trimHex: '#E5EAF2',
    bottomHex: '#354969',
    footwearHex: '#EFF3F8',
    roughness: 0.87,
    metalness: 0.02,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
  {
    id: 'dior',
    brand: 'Evening Tailored',
    title: 'Mist-Slate Blazer & Wide Pleated Drape',
    maleSilhouette: 'Relaxed slate-blue atelier double-breasted blazer over oxford shirt + wide pleated trousers',
    femaleSilhouette: 'Tailored dove-slate modest blazer over mock-neck knit + wide-leg pleated trousers',
    fabric: 'silk-twill',
    fabricLabel: 'Matte Gabardine',
    shirtStyleId: 'oxford-button',
    blazerStyleId: 'double-breasted',
    pantsStyleId: 'pleated-wide',
    shoesStyleId: 'penny-loafers',
    defaultHairMale: 'side-part',
    defaultHairFemale: 'curtain-bob',
    topHex: '#5F6D80',
    shirtHex: '#EFECE6',
    trimHex: '#E2E8F0',
    bottomHex: '#313947',
    footwearHex: '#23262E',
    roughness: 0.86,
    metalness: 0.02,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
  {
    id: 'chanel',
    brand: 'Tweed Classic',
    title: 'Bouclé Tweed Jacket & Wide-Leg Ensemble',
    maleSilhouette: 'Textured graphite bouclé boxy jacket over cream tee + relaxed charcoal wide trousers',
    femaleSilhouette: 'Refined heather-charcoal bouclé tweed jacket over modest mock-neck + wide trousers',
    fabric: 'tweed',
    fabricLabel: 'Fine Bouclé Tweed',
    shirtStyleId: 'mock-neck',
    blazerStyleId: 'tweed-jacket',
    pantsStyleId: 'pleated-wide',
    shoesStyleId: 'penny-loafers',
    defaultHairMale: 'taper-fade',
    defaultHairFemale: 'low-bun',
    topHex: '#3B3F47',
    shirtHex: '#EFECE6',
    trimHex: '#EFECE6',
    bottomHex: '#2E323B',
    footwearHex: '#23262E',
    roughness: 0.92,
    metalness: 0.01,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
  {
    id: 'prada',
    brand: 'Minimal Nylon',
    title: 'Re-Nylon Overshirt & Khaki Baggy Cargo',
    maleSilhouette: 'Matte slate-charcoal Re-Nylon boxy overshirt over white tee + khaki wide-leg cargo pants',
    femaleSilhouette: 'Matte slate-charcoal Re-Nylon boxy overshirt over ribbed knit + wide-leg khaki cargos',
    fabric: 'nylon',
    fabricLabel: 'Re-Nylon Weave',
    shirtStyleId: 'boxy-tee',
    blazerStyleId: 're-nylon-overshirt',
    pantsStyleId: 'baggy-cargo',
    shoesStyleId: 'chunky-sneakers',
    defaultHairMale: 'wolf-cut',
    defaultHairFemale: 'layered-waves',
    topHex: '#353B45',
    shirtHex: '#EAE6DF',
    trimHex: '#C8A464',
    bottomHex: '#C5B090',
    footwearHex: '#EAE6DF',
    roughness: 0.86,
    metalness: 0.02,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
  {
    id: 'bottega-veneta',
    brand: 'Woven Leather',
    title: 'Sage Pine Merino Knit & Earth Cargo',
    maleSilhouette: 'Sculpted sage-pine relaxed knit pullover + warm umber wide-leg cargos & suede trainers',
    femaleSilhouette: 'Sculpted moss-pine boxy knit sweater + earthy wide-leg trousers & suede trainers',
    fabric: 'knit',
    fabricLabel: 'Matte Merino Knit',
    shirtStyleId: 'mock-neck',
    blazerStyleId: 'none',
    pantsStyleId: 'baggy-cargo',
    shoesStyleId: 'chelsea-boots',
    defaultHairMale: 'curtain-flow',
    defaultHairFemale: 'voluminous-curls',
    topHex: '#2F5242',
    shirtHex: '#2F5242',
    trimHex: '#9A6336',
    bottomHex: '#463D36',
    footwearHex: '#4B392C',
    roughness: 0.9,
    metalness: 0.01,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
  {
    id: 'saint-laurent',
    brand: 'Midnight Edge',
    title: 'Warm Charcoal Overcoat & Loose Mock-Neck',
    maleSilhouette: 'Structured warm-graphite boxy overcoat over oatmeal mock-neck + relaxed wide trousers',
    femaleSilhouette: 'Structured graphite coat over modest cream turtleneck + relaxed wide-leg trousers',
    fabric: 'tweed',
    fabricLabel: 'Matte Wool Twill',
    shirtStyleId: 'mock-neck',
    blazerStyleId: 'long-overcoat',
    pantsStyleId: 'pleated-wide',
    shoesStyleId: 'chelsea-boots',
    defaultHairMale: 'buzz-cut',
    defaultHairFemale: 'curtain-bob',
    topHex: '#2E323A',
    shirtHex: '#E7DCC6',
    trimHex: '#CBD5E1',
    bottomHex: '#23262E',
    footwearHex: '#1D1F24',
    roughness: 0.88,
    metalness: 0.02,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
  {
    id: 'gucci',
    brand: 'Garden Print',
    title: 'Heritage Claret Rugby Knit & Wide Denim',
    maleSilhouette: 'Warm claret rugby stripe boxy knit + relaxed navy wide-leg selvedge trousers & court trainers',
    femaleSilhouette: 'Claret-cream stripe modest knit polo + relaxed navy wide-leg trousers & court sneakers',
    fabric: 'knit',
    fabricLabel: 'Matte Jacquard Knit',
    shirtStyleId: 'rugby-stripe',
    blazerStyleId: 'none',
    pantsStyleId: 'selvedge-denim',
    shoesStyleId: 'court-trainers',
    defaultHairMale: 'wavy-volume',
    defaultHairFemale: 'silk-ribbon',
    topHex: '#6E2A36',
    shirtHex: '#6E2A36',
    trimHex: '#257947',
    bottomHex: '#2D3748',
    footwearHex: '#EFECE6',
    roughness: 0.91,
    metalness: 0.01,
    hasFullTop: true,
    hasFullBottom: true,
    hasFootwear: true,
    coverage: 'modest-campus',
  },
];

export const LUXURY_PERFUMES: LuxuryPerfumeSpec[] = [
  // Original scent names. Ids are kept so saved avatars still load.
  { id: 'creed-aventus', brand: 'Fresh', name: 'Citrus Birch', notes: 'Bergamot · Pineapple · Birch', shimmerHex: '#FDE68A' },
  { id: 'mfk-br540', brand: 'Warm', name: 'Saffron Amber', notes: 'Saffron · Jasmine · Amberwood', shimmerHex: '#FB7185' },
  { id: 'tom-ford-oud-wood', brand: 'Woody', name: 'Rosewood Oud', notes: 'Rosewood · Oud · Cardamom', shimmerHex: '#D97706' },
  { id: 'dior-sauvage-elixir', brand: 'Spiced', name: 'Lavender Spice', notes: 'Cinnamon · Lavender · Licorice', shimmerHex: '#38BDF8' },
  { id: 'chanel-no5', brand: 'Floral', name: 'Aldehyde Bloom', notes: 'Aldehydes · Ylang-Ylang · Sandalwood', shimmerHex: '#FCD34D' },
  { id: 'byredo-gypsy-water', brand: 'Green', name: 'Pine Water', notes: 'Juniper · Pine Needles · Vanilla', shimmerHex: '#A7F3D0' },
  { id: 'le-labo-santal-33', brand: 'Woody', name: 'Sandal Iris', notes: 'Cardamom · Iris · Sandalwood', shimmerHex: '#E2E8F0' },
  { id: 'jo-malone-wood-sage', brand: 'Fresh', name: 'Sea Salt Sage', notes: 'Ambrette · Sea Salt · Sage', shimmerHex: '#BAE6FD' },
  { id: 'ysl-libre', brand: 'Floral', name: 'Orange Blossom', notes: 'Lavender · Orange Blossom · Musk', shimmerHex: '#FBBF24' },
  { id: 'lv-imagination', brand: 'Fresh', name: 'Black Tea Citron', notes: 'Citron · Black Tea · Ambrox', shimmerHex: '#60A5FA' },
];

export function getOutfitById(id?: string): LuxuryOutfitSpec {
  return LUXURY_OUTFITS.find((o) => o.id === id) ?? LUXURY_OUTFITS[0];
}

export function getPerfumeById(id?: string): LuxuryPerfumeSpec | null {
  if (!id) return null;
  return LUXURY_PERFUMES.find((p) => p.id === id) ?? null;
}

export function getDefaultOutfitIdForGender(gender: AvatarGender): string {
  return gender === 'female' ? 'ralph-lauren' : 'prada';
}

export interface ResolvedAvatarAppearance {
  outfitSpec: LuxuryOutfitSpec;
  hairStyleId: HairStyleId;
  hairColorHex: string;
  shirtStyleId: ShirtStyleId;
  shirtColorHex: string;
  blazerStyleId: BlazerStyleId;
  blazerColorHex: string;
  pantsStyleId: PantsStyleId;
  pantsColorHex: string;
  shoesStyleId: ShoesStyleId;
  shoesColorHex: string;
  fabricWeave: ClothWeaveType;
}

export function resolveAvatarAppearance(config: AvatarConfig): ResolvedAvatarAppearance {
  const spec = getOutfitById(config.outfitId ?? getDefaultOutfitIdForGender(config.gender));
  const defaultHair =
    config.gender === 'female' ? spec.defaultHairFemale : spec.defaultHairMale;

  return {
    outfitSpec: spec,
    hairStyleId: config.hairStyleId ?? defaultHair,
    hairColorHex: config.hairColorHex ?? config.hairColor ?? '#1B1817',
    shirtStyleId: config.shirtStyleId ?? spec.shirtStyleId,
    shirtColorHex: config.shirtColorHex ?? spec.shirtHex,
    blazerStyleId: config.blazerStyleId ?? spec.blazerStyleId,
    blazerColorHex: config.blazerColorHex ?? spec.topHex,
    pantsStyleId: config.pantsStyleId ?? spec.pantsStyleId,
    pantsColorHex: config.pantsColorHex ?? spec.bottomHex,
    shoesStyleId: config.shoesStyleId ?? spec.shoesStyleId,
    shoesColorHex: config.shoesColorHex ?? spec.footwearHex,
    fabricWeave: config.fabricWeave ?? spec.fabric,
  };
}

export function getAvatarAppearanceKey(config: AvatarConfig): string {
  const r = resolveAvatarAppearance(config);
  return [
    config.gender,
    config.skinTone ?? '',
    r.outfitSpec.id,
    r.hairStyleId,
    r.hairColorHex,
    r.shirtStyleId,
    r.shirtColorHex,
    r.blazerStyleId,
    r.blazerColorHex,
    r.pantsStyleId,
    r.pantsColorHex,
    r.shoesStyleId,
    r.shoesColorHex,
    r.fabricWeave,
  ].join('|');
}

export function isModularAvatarCompulsoryDecent(config: AvatarConfig): boolean {
  const r = resolveAvatarAppearance(config);
  return (
    isOutfitCompulsoryDecent(r.outfitSpec) &&
    Boolean(r.shirtStyleId && r.pantsStyleId && r.shoesStyleId)
  );
}
