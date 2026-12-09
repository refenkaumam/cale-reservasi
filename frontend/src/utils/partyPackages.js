export const PARTY_PACKAGES = [
  { id: 'bronze', name: 'Bronze Package', pricePerPax: 110000, rangeLabel: '5–9 org' },
  { id: 'silver', name: 'Silver Package', pricePerPax: 115000, rangeLabel: '10–24 org' },
  { id: 'gold', name: 'Gold Package', pricePerPax: 110000, rangeLabel: '25+ org' },
];

export const PARTY_FOODS = [
  { n: 'Chicken Sambal Matah', o: ['Nasi Putih', 'Nasi Jeruk'] },
  { n: 'Chicken Sambal Bawang', o: ['Nasi Putih', 'Nasi Jeruk'] },
  { n: 'Korean Chicken Spicy', o: [] },
  { n: 'Chicken Thai Basil', o: ['Telur Matang', 'Telur Setengah Matang'] },
];

export const PARTY_DRINKS = [
  { n: 'Lemon Tea', o: ['Ice', 'Hot'] },
  { n: 'Mango Squash', o: [] },
  { n: 'Creamy Mango', o: [] },
  { n: 'Creamy Coconut Coffee', o: [] },
];

export const PARTY_ADDONS = [
  { n: 'Standing Background', p: 500000 },
  { n: 'Tambah Jam (Party)', p: 50000 },
];

export const getRecommendedPackage = (org) => {
  const n = Number(org) || 0;
  if (n >= 25) return PARTY_PACKAGES[2]; // Gold
  if (n >= 10) return PARTY_PACKAGES[1]; // Silver
  return PARTY_PACKAGES[0]; // Bronze
};

export const isPackageItemName = (name) =>
  PARTY_PACKAGES.some((pkg) => String(name || '').startsWith(pkg.name));

export const countPartySelections = (items = []) => {
  let food = 0;
  let drink = 0;
  items.forEach((it) => {
    const name = String(it.n || '');
    const qty = Number(it.qty) || 0;
    if (name.startsWith('[Food] ')) food += qty;
    if (name.startsWith('[Minuman] ')) drink += qty;
  });
  return { food, drink };
};
