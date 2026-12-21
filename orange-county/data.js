// Orange County data. Coordinates are approximate [lon, lat] — this is a
// *schematic* map: city territories are generated from city centres + a size
// weight (see map.js), not from surveyed boundaries.
window.OC_DATA = {
  regions: [
    { id: 'north',   name: 'North County',   color: '#f3c58f', blurb: 'Foothills, old citrus towns and the Brea–Fullerton college corridor.' },
    { id: 'central', name: 'Central County', color: '#f5e08a', blurb: 'The urban core: Anaheim resort district, Santa Ana civic center, and Irvine.' },
    { id: 'west',    name: 'West County',    color: '#9fd3c7', blurb: 'Surf, harbors and wetlands from Seal Beach down to Newport.' },
    { id: 'south',   name: 'South County',   color: '#c9b8ee', blurb: 'Canyons, coves and mission-era history down to the San Diego line.' },
  ],

  // area ≈ sq mi (rough) — drives how much room a city gets on the map
  cities: [
    // North
    { id: 'brea',        name: 'Brea',                    region: 'north',   ll: [-117.895, 33.925], area: 12 },
    { id: 'la-habra',    name: 'La Habra',                region: 'north',   ll: [-117.955, 33.930], area: 7 },
    { id: 'fullerton',   name: 'Fullerton',               region: 'north',   ll: [-117.925, 33.880], area: 22 },
    { id: 'placentia',   name: 'Placentia',               region: 'north',   ll: [-117.865, 33.875], area: 7 },
    { id: 'yorba-linda', name: 'Yorba Linda',             region: 'north',   ll: [-117.805, 33.890], area: 20 },
    { id: 'buena-park',  name: 'Buena Park',              region: 'north',   ll: [-118.005, 33.870], area: 11 },
    { id: 'la-palma',    name: 'La Palma',                region: 'north',   ll: [-118.040, 33.850], area: 2 },
    // Central
    { id: 'anaheim',     name: 'Anaheim',                 region: 'central', ll: [-117.895, 33.825], area: 50 },
    { id: 'orange',      name: 'Orange',                  region: 'central', ll: [-117.835, 33.790], area: 26 },
    { id: 'villa-park',  name: 'Villa Park',              region: 'central', ll: [-117.815, 33.820], area: 2 },
    { id: 'santa-ana',   name: 'Santa Ana',               region: 'central', ll: [-117.880, 33.745], area: 27 },
    { id: 'tustin',      name: 'Tustin',                  region: 'central', ll: [-117.825, 33.735], area: 11 },
    { id: 'garden-grove',name: 'Garden Grove',            region: 'central', ll: [-117.955, 33.775], area: 18 },
    { id: 'stanton',     name: 'Stanton',                 region: 'central', ll: [-117.990, 33.800], area: 3 },
    { id: 'irvine',      name: 'Irvine',                  region: 'central', ll: [-117.765, 33.672], area: 90 },
    // West
    { id: 'cypress',     name: 'Cypress',                 region: 'west',    ll: [-118.035, 33.820], area: 7 },
    { id: 'los-alamitos',name: 'Los Alamitos',            region: 'west',    ll: [-118.070, 33.800], area: 4 },
    { id: 'seal-beach',  name: 'Seal Beach',              region: 'west',    ll: [-118.090, 33.750], area: 11 },
    { id: 'westminster', name: 'Westminster',             region: 'west',    ll: [-118.000, 33.752], area: 10 },
    { id: 'fountain-valley', name: 'Fountain Valley',     region: 'west',    ll: [-117.950, 33.710], area: 9 },
    { id: 'huntington-beach', name: 'Huntington Beach',   region: 'west',    ll: [-118.000, 33.670], area: 27 },
    { id: 'costa-mesa',  name: 'Costa Mesa',              region: 'west',    ll: [-117.915, 33.660], area: 16 },
    { id: 'newport-beach', name: 'Newport Beach',         region: 'west',    ll: [-117.905, 33.608], area: 22 },
    // South
    { id: 'lake-forest', name: 'Lake Forest',             region: 'south',   ll: [-117.690, 33.650], area: 16 },
    { id: 'aliso-viejo', name: 'Aliso Viejo',             region: 'south',   ll: [-117.725, 33.568], area: 7 },
    { id: 'laguna-hills',name: 'Laguna Hills',            region: 'south',   ll: [-117.700, 33.610], area: 6 },
    { id: 'laguna-woods',name: 'Laguna Woods',            region: 'south',   ll: [-117.730, 33.610], area: 3 },
    { id: 'mission-viejo',name: 'Mission Viejo',          region: 'south',   ll: [-117.655, 33.595], area: 18 },
    { id: 'rancho-santa-margarita', name: 'Rancho Santa Margarita', region: 'south', ll: [-117.600, 33.640], area: 13 },
    { id: 'laguna-beach',name: 'Laguna Beach',            region: 'south',   ll: [-117.770, 33.545], area: 9 },
    { id: 'laguna-niguel',name: 'Laguna Niguel',          region: 'south',   ll: [-117.705, 33.530], area: 15 },
    { id: 'dana-point',  name: 'Dana Point',              region: 'south',   ll: [-117.695, 33.475], area: 6 },
    { id: 'san-juan-capistrano', name: 'San Juan Capistrano', region: 'south', ll: [-117.650, 33.500], area: 14 },
    { id: 'san-clemente',name: 'San Clemente',            region: 'south',   ll: [-117.615, 33.435], area: 18 },
  ],

  // Unincorporated hills & forest (not a city; fills the eastern ridge)
  wild: { id: 'wild', name: 'Cleveland National Forest & foothills', ll: [-117.54, 33.70], area: 120 },

  // County outline, clockwise from the Seal Beach corner. `coast` is the shoreline.
  coast: [[-118.115,33.755],[-118.09,33.735],[-118.05,33.695],[-118.00,33.645],[-117.96,33.615],[-117.92,33.602],[-117.88,33.585],[-117.84,33.568],[-117.80,33.535],[-117.76,33.50],[-117.72,33.46],[-117.68,33.43],[-117.62,33.395],[-117.595,33.385]],
  inland: [[-117.51,33.455],[-117.41,33.51],[-117.44,33.62],[-117.52,33.69],[-117.60,33.76],[-117.66,33.85],[-117.72,33.92],[-117.78,33.945],[-117.93,33.945],[-117.99,33.945],[-118.03,33.89],[-118.08,33.84],[-118.12,33.79]],

  // tier 1 = visible on the county view, 2 = region view, 3 = city view.
  // icon: a hand-animated marker; omitted → generic pin.
  places: [
    { id: 'disneyland', name: 'Disneyland Resort', city: 'anaheim', ll: [-117.919, 33.812], tier: 1, icon: 'castle',
      blurb: 'Opened in 1955 and still the county’s biggest draw — two theme parks and a shopping district.' },
    { id: 'knotts', name: 'Knott’s Berry Farm', city: 'buena-park', ll: [-118.000, 33.844], tier: 1, icon: 'coaster',
      blurb: 'Started as a roadside berry stand in the 1920s; now a park of coasters and boysenberry pie.' },
    { id: 'angel-stadium', name: 'Angel Stadium', city: 'anaheim', ll: [-117.883, 33.800], tier: 1, icon: 'stadium',
      blurb: 'Home of the Angels since 1966, with the famous big “A” out beyond the outfield.' },
    { id: 'great-park', name: 'Orange County Great Park', city: 'irvine', ll: [-117.727, 33.674], tier: 1, icon: 'balloon',
      blurb: 'Built on the former El Toro Marine base. Look for the tethered orange balloon.' },
    { id: 'hb-pier', name: 'Huntington Beach Pier', city: 'huntington-beach', ll: [-118.004, 33.655], tier: 1, icon: 'pier',
      blurb: 'The anchor of “Surf City, USA” — surfers, bonfires and sunset walks.' },
    { id: 'newport-harbor', name: 'Newport Harbor', city: 'newport-beach', ll: [-117.905, 33.605], tier: 1, icon: 'sailboat',
      blurb: 'One of the largest small-craft harbors on the West Coast, ringed by islands and docks.' },
    { id: 'mission-sjc', name: 'Mission San Juan Capistrano', city: 'san-juan-capistrano', ll: [-117.663, 33.502], tier: 1, icon: 'mission',
      blurb: 'Founded in 1776. Legend says the swallows return every March 19th.' },

    // tier 2 — appear when you zoom into a region
    { id: 'honda-center', name: 'Honda Center', city: 'anaheim', ll: [-117.877, 33.808], tier: 2, kind: 'venue',
      blurb: 'Arena home of the Anaheim Ducks and a major concert stop.' },
    { id: 'packing-district', name: 'Anaheim Packing District', city: 'anaheim', ll: [-117.911, 33.835], tier: 2, kind: 'food',
      blurb: 'A food hall in a restored citrus packing house.' },
    { id: 'old-towne-orange', name: 'Old Towne Orange', city: 'orange', ll: [-117.852, 33.788], tier: 2, kind: 'food',
      blurb: 'Historic plaza circle with antique shops and cafés.' },
    { id: 'uci', name: 'UC Irvine', city: 'irvine', ll: [-117.835, 33.652], tier: 2, kind: 'school',
      blurb: 'Research university set in a ring of eucalyptus-lined paths.' },
    { id: 'spectrum', name: 'Irvine Spectrum Center', city: 'irvine', ll: [-117.743, 33.650], tier: 2, kind: 'shop',
      blurb: 'Outdoor mall with a giant Ferris wheel.' },
    { id: 'pacific-city', name: 'Pacific City', city: 'huntington-beach', ll: [-118.006, 33.657], tier: 2, kind: 'food',
      blurb: 'Oceanfront dining and shopping steps from the pier.' },
    { id: 'bolsa-chica', name: 'Bolsa Chica Ecological Reserve', city: 'huntington-beach', ll: [-118.035, 33.688], tier: 2, kind: 'nature',
      blurb: 'Coastal wetlands that are a stopover for migrating birds.' },
    { id: 'south-coast-plaza', name: 'South Coast Plaza', city: 'costa-mesa', ll: [-117.886, 33.691], tier: 2, kind: 'shop',
      blurb: 'One of the largest shopping centers in the country.' },
    { id: 'fashion-island', name: 'Fashion Island', city: 'newport-beach', ll: [-117.875, 33.617], tier: 2, kind: 'shop',
      blurb: 'Open-air hilltop shopping center with ocean views.' },
    { id: 'balboa-island', name: 'Balboa Island', city: 'newport-beach', ll: [-117.896, 33.606], tier: 2, kind: 'food',
      blurb: 'A tiny island community reached by a three-car ferry.' },
    { id: 'main-beach', name: 'Main Beach & Heisler Park', city: 'laguna-beach', ll: [-117.783, 33.543], tier: 2, kind: 'nature',
      blurb: 'Bluff-top park and the classic Laguna cove.' },
    { id: 'dana-harbor', name: 'Dana Point Harbor', city: 'dana-point', ll: [-117.706, 33.460], tier: 2, kind: 'nature',
      blurb: 'Marina, whale-watching and tall-ship tours.' },
    { id: 'sc-pier', name: 'San Clemente Pier', city: 'san-clemente', ll: [-117.622, 33.419], tier: 2, kind: 'nature',
      blurb: 'A 1920s pier and a surf break known to locals.' },

    // tier 3 — appear when you zoom into a city
    { id: 'dca', name: 'Disney California Adventure', city: 'anaheim', ll: [-117.9215, 33.8060], tier: 3, kind: 'venue',
      blurb: 'The sister park, themed on California.' },
    { id: 'downtown-disney', name: 'Downtown Disney District', city: 'anaheim', ll: [-117.924, 33.8095], tier: 3, kind: 'shop',
      blurb: 'Shops and restaurants between the parks.' },
    { id: 'great-park-carousel', name: 'Great Park Carousel', city: 'irvine', ll: [-117.7235, 33.6735], tier: 3, kind: 'venue',
      blurb: 'A hand-painted 1920s-style carousel beside the balloon.' },
    { id: 'great-park-sports', name: 'Great Park Sports Park', city: 'irvine', ll: [-117.7330, 33.6840], tier: 3, kind: 'venue',
      blurb: 'Soccer fields and an events arena on the old airfield.' },
    { id: 'los-rios', name: 'Los Rios District', city: 'san-juan-capistrano', ll: [-117.6655, 33.5035], tier: 3, kind: 'food',
      blurb: 'The oldest residential neighborhood in California, a block from the Mission.' },
  ],
};
