/**
 * Islamabad & Rawalpindi — sectors with sub-sectors.
 * Dropdown shows: "F-10 — Markaz", "F-10 — Main Boulevard", etc.
 */

const islamabadSectors = [
  { name: "F-5", subs: ["General", "Markaz", "Jinnah Super"] },
  { name: "F-6", subs: ["General", "Markaz", "Super Market", "Marrir Hassan", "Kohsar Road"] },
  { name: "F-7", subs: ["General", "Markaz", "Jinnah Super", "Commercial Area"] },
  { name: "F-8", subs: ["General", "Markaz", "Ayub Market", "Nargis Road"] },
  { name: "F-9", subs: ["General", "Markaz"] },
  { name: "F-10", subs: ["General", "Markaz", "Main Service Road", "Melody", "Service Road East", "Service Road West"] },
  { name: "F-11", subs: ["General", "Markaz", "Main Boulevard"] },
  { name: "G-5", subs: ["General"] },
  { name: "G-6", subs: ["General", "Markaz", "Sector Center"] },
  { name: "G-7", subs: ["General", "Markaz"] },
  { name: "G-8", subs: ["General", "Markaz", "Centaurus Area"] },
  { name: "G-9", subs: ["General", "Markaz"] },
  { name: "G-10", subs: ["General", "Markaz", "Sector Park"] },
  { name: "G-11", subs: ["General", "Markaz", "Main Road"] },
  { name: "G-12", subs: ["General"] },
  { name: "G-13", subs: ["General", "Markaz"] },
  { name: "G-14", subs: ["General"] },
  { name: "G-15", subs: ["General"] },
  { name: "H-8", subs: ["General", "Markaz"] },
  { name: "H-9", subs: ["General", "Markaz"] },
  { name: "H-10", subs: ["General"] },
  { name: "H-11", subs: ["General", "Markaz"] },
  { name: "H-12", subs: ["General"] },
  { name: "H-13", subs: ["General"] },
  { name: "I-8", subs: ["General", "Markaz", "Main Boulevard", "Park Road"] },
  { name: "I-9", subs: ["General", "Markaz"] },
  { name: "I-10", subs: ["General", "Markaz", "Sector Center"] },
  { name: "I-11", subs: ["General", "Markaz"] },
  { name: "I-12", subs: ["General"] },
  { name: "I-13", subs: ["General"] },
  { name: "I-14", subs: ["General"] },
  { name: "I-15", subs: ["General"] },
  { name: "I-16", subs: ["General"] },
  { name: "I-17", subs: ["General"] },
  { name: "I-18", subs: ["General"] },
  { name: "E-7", subs: ["General", "Markaz"] },
  { name: "E-8", subs: ["General", "Markaz"] },
  { name: "E-9", subs: ["General"] },
  { name: "E-11", subs: ["General", "Markaz", "Main Road"] },
  { name: "E-12", subs: ["General"] },
  { name: "D-12", subs: ["General", "Markaz", "Main Road"] },
  { name: "D-17", subs: ["General"] },
  { name: "Blue Area", subs: ["General", "Block A", "Block B", "Block C", "Block F", "Jinnah Avenue"] },
  { name: "Diplomatic Enclave", subs: ["General", "Embassy Zone"] },
  { name: "Bahria Town", subs: ["General", "Phase 1", "Phase 2", "Phase 3", "Phase 4", "Phase 5", "Phase 6", "Phase 7", "Phase 8", "Overseas Enclave", "Greens", "Awami Villas"] },
  { name: "Bahria Enclave", subs: ["General", "Sector A", "Sector B", "Sector C", "Sector N", "Sector O"] },
  { name: "DHA Islamabad", subs: ["General", "Phase 1", "Phase 2", "Phase 3", "Phase 4", "Phase 5", "Defence Avenue"] },
  { name: "Bani Gala", subs: ["General", "Main Road", "Hill Road", "Park View"] },
  { name: "Bari Imam", subs: ["General", "Main Road"] },
  { name: "Margalla Town", subs: ["General", "Phase 1", "Phase 2", "Phase 3"] },
  { name: "Park Road", subs: ["General", "Chattah Bakhtawar", "Korang Town"] },
  { name: "Lehtrar Road", subs: ["General", "Bari Imam Road"] },
  { name: "Tarlai", subs: ["General", "Tarlai Kalan", "Tarlai Khurd", "Main Road"] },
  { name: "Koral", subs: ["General", "Main Road", "Expressway Side"] },
  { name: "Bhara Kahu", subs: ["General", "Main Bazaar", "Murree Road"] },
  { name: "Sihala", subs: ["General", "Main Road"] },
  { name: "PWD", subs: ["General", "Housing Scheme"] },
  { name: "Soan Garden", subs: ["General", "Block A", "Block B", "Block C"] },
  { name: "Gulberg Greens", subs: ["General", "Residencia", "Main Boulevard"] },
  { name: "Top City", subs: ["General", "Block A", "Block B"] },
  { name: "Capital Smart City", subs: ["General", "Overseas Block", "Harmony Block"] },
  { name: "Nilore", subs: ["General", "Main Road", "Farms Area"] },
  { name: "Chak Shahzad", subs: ["General"] },
  { name: "Kuri Road", subs: ["General", "Model Town"] },
  { name: "Zero Point", subs: ["General", "Interchange"] },
  { name: "Aabpara", subs: ["General", "GPO Area"] },
  { name: "Naval Anchorage", subs: ["General", "Block A", "Block B"] },
  { name: "Askari 14", subs: ["General", "Sector A", "Sector B"] },
  { name: "Jinnah Garden", subs: ["General"] },
  { name: "Multi Gardens", subs: ["General", "Phase 1", "Phase 2"] },
  { name: "B-17", subs: ["General", "Multi Gardens B-17"] },
  { name: "C-15", subs: ["General"] },
  { name: "C-16", subs: ["General"] },
  { name: "C-17", subs: ["General"] },
  { name: "C-18", subs: ["General"] },
];

const rawalpindiSectors = [
  { name: "Saddar", subs: ["General", "Raja Bazaar", "Bhabra Bazaar", "Bank Road", "Haider Road", "Liaquat Road", "Asghar Mall", "Artillery Road"] },
  { name: "Commercial Market", subs: ["General", "Block A", "Block B", "Main Road"] },
  { name: "Committee Chowk", subs: ["General", "Murree Road Side", "Saddar Side"] },
  { name: "Lalkurti", subs: ["General", "Main Bazaar", "Tench Road"] },
  { name: "Afshan Colony", subs: ["General"] },
  { name: "Chaklala", subs: ["General", "Scheme 1", "Scheme 2", "Scheme 3", "Cantonment", "Airport Road"] },
  { name: "Westridge", subs: ["General", "Phase 1", "Phase 2", "Phase 3", "Main Road"] },
  { name: "Peshawar Road", subs: ["General", "Chaklala Side", "Saddar Side", "Askari Side"] },
  { name: "Murree Road", subs: ["General", "Committee Chowk", "Lalkurti", "Satellite Town", "Faizabad"] },
  { name: "Satellite Town", subs: ["General", "A Block", "B Block", "C Block", "D Block", "E Block", "F Block", "Main Market"] },
  { name: "Tench Bhata", subs: ["General", "Main Road"] },
  { name: "Adyala Road", subs: ["General", "Chakri Road Junction", "Housing Societies"] },
  { name: "Gulistan Colony", subs: ["General"] },
  { name: "Gulraiz Housing Scheme", subs: ["General", "Phase 1", "Phase 2"] },
  { name: "Gulshan Abad", subs: ["General"] },
  { name: "Shamsabad", subs: ["General", "Main Road"] },
  { name: "Sadiqabad", subs: ["General"] },
  { name: "Dhoke Kala Khan", subs: ["General", "Main Road"] },
  { name: "Dhoke Gujran", subs: ["General"] },
  { name: "Dhoke Chaudrian", subs: ["General"] },
  { name: "Dhoke Elahi Baksh", subs: ["General"] },
  { name: "Dhoke Ratta", subs: ["General"] },
  { name: "Dhoke Naju", subs: ["General"] },
  { name: "Dhoke Hassu", subs: ["General"] },
  { name: "Dhoke Khabba", subs: ["General"] },
  { name: "Dhoke Mangtal", subs: ["General"] },
  { name: "Dhoke Syedan", subs: ["General"] },
  { name: "R.A. Bazaar", subs: ["General", "Main Road"] },
  { name: "Cantonment", subs: ["General", "Lalazar", "Race Course", "Cavalry Ground"] },
  { name: "Airport Housing Society", subs: ["General", "Block A", "Block B", "Block C"] },
  { name: "Askari", subs: ["General", "Askari 1", "Askari 2", "Askari 3", "Askari 4", "Askari 5", "Askari 6", "Askari 7", "Askari 8", "Askari 9", "Askari 10", "Askari 11", "Askari 12", "Askari 13", "Askari 14"] },
  { name: "Bahria Town", subs: ["General", "Phase 1", "Phase 2", "Phase 3", "Phase 4", "Phase 5", "Phase 6", "Phase 7", "Phase 8", "Overseas Enclave", "Safari Valley", "Greens"] },
  { name: "DHA Rawalpindi", subs: ["General", "Phase 1", "Phase 2", "Main Boulevard"] },
  { name: "Gulshan-e-Iqbal", subs: ["General"] },
  { name: "Gulzar-e-Quaid", subs: ["General"] },
  { name: "Pindora", subs: ["General", "Main Road"] },
  { name: "Pirwadhai", subs: ["General", "Pirwadhai Mor", "Main Bazaar"] },
  { name: "Sawan Garden", subs: ["General"] },
  { name: "Gangal", subs: ["General"] },
  { name: "Holy Family Road", subs: ["General"] },
  { name: "6th Road", subs: ["General", "Commercial Area"] },
  { name: "7th Road", subs: ["General"] },
  { name: "8th Road", subs: ["General"] },
  { name: "9th Road", subs: ["General"] },
  { name: "Misrial Road", subs: ["General"] },
  { name: "Range Road", subs: ["General"] },
  { name: "College Road", subs: ["General"] },
  { name: "Stadium Road", subs: ["General"] },
  { name: "Chakri Road", subs: ["General", "Interchange"] },
  { name: "G.T. Road", subs: ["General", "Rawat", "Tarnol Side"] },
  { name: "Defence Road", subs: ["General"] },
  { name: "Chak Beli Khan", subs: ["General"] },
  { name: "Fauji Colony", subs: ["General"] },
  { name: "Harley Street", subs: ["General"] },
  { name: "Tipu Road", subs: ["General"] },
  { name: "Munawar Colony", subs: ["General"] },
  { name: "Muslim Town", subs: ["General"] },
  { name: "New Katarian", subs: ["General"] },
  { name: "Old Katarian", subs: ["General"] },
  { name: "Nazimabad", subs: ["General"] },
  { name: "Shakrial", subs: ["General", "Main Road"] },
  { name: "Khanna", subs: ["General"] },
  { name: "Gawalmandi", subs: ["General"] },
  { name: "Warispura", subs: ["General"] },
  { name: "Rehmanabad", subs: ["General"] },
  { name: "Gulberg", subs: ["General", "Main Road"] },
  { name: "Officers Colony", subs: ["General"] },
  { name: "P.A.F. Colony", subs: ["General"] },
  { name: "Naval Colony", subs: ["General"] },
  { name: "Fazaia Colony", subs: ["General"] },
  { name: "Lane 1", subs: ["General"] },
  { name: "Lane 2", subs: ["General"] },
  { name: "Lane 3", subs: ["General"] },
  { name: "Lane 4", subs: ["General"] },
  { name: "Lane 5", subs: ["General"] },
  { name: "Lane 6", subs: ["General"] },
];

/** Flatten sectors + sub-sectors for searchable dropdown */
export const getFlatAreasForRegion = (regionId) => {
  const region = getRegionById(regionId);
  const list = [];

  (region.sectors || []).forEach(({ name, subs }) => {
    if (subs?.length) {
      subs.forEach((sub) => {
        if (sub === "General") {
          list.push(name);
        } else {
          list.push(`${name} — ${sub}`);
        }
      });
    } else {
      list.push(name);
    }
  });

  return [...new Set(list)].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
};

export const DELIVERY_REGIONS = [
  {
    id: "islamabad",
    name: "Islamabad",
    city: "Islamabad",
    sectors: islamabadSectors,
    bbox: { minLat: 33.6, maxLat: 33.78, minLon: 72.82, maxLon: 73.15 },
    center: { latitude: 33.6844, longitude: 73.0479 },
  },
  {
    id: "rawalpindi",
    name: "Rawalpindi",
    city: "Rawalpindi",
    sectors: rawalpindiSectors,
    bbox: { minLat: 33.52, maxLat: 33.65, minLon: 72.95, maxLon: 73.1 },
    center: { latitude: 33.5651, longitude: 73.0169 },
  },
];

export const getRegionById = (id) =>
  DELIVERY_REGIONS.find((r) => r.id === id) || DELIVERY_REGIONS[0];

/** Backward compat */
export const getAreasForRegion = getFlatAreasForRegion;
