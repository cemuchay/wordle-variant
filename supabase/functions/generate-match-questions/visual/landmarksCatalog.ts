// Pure-TS stylized multi-layer architectural postcard SVG catalog for World Landmarks (`landmarks`).
// All coordinates live in a crisp 180x110 travel-postcard viewBox (0ms load, offline, anti-cheat IDs).

export interface LandmarkLayer {
   d: string;
   fill: string;
   opacity?: number;
   stroke?: string;
   strokeWidth?: number;
}

export interface LandmarkEntry {
   id: string;
   name: string;
   city: string;
   country: string;
   continent: "Europe" | "Asia" | "Africa" | "North America" | "South America" | "Oceania";
   tier: 1 | 2 | 3 | 4 | 5;
   skyTop: string;
   skyBottom: string;
   groundHex: string;
   sunPos?: [number, number, number]; // cx, cy, r
   sunHex?: string;
   layers: readonly LandmarkLayer[];
   explanation: string;
}

const L = (d: string, fill: string, opacity?: number): LandmarkLayer =>
   opacity !== undefined ? { d, fill, opacity } : { d, fill };
const ST = (d: string, stroke: string, strokeWidth = 2): LandmarkLayer => ({
   d,
   fill: "none",
   stroke,
   strokeWidth,
});

export const LANDMARKS_CATALOG: readonly LandmarkEntry[] = [
   {
      id: "lm01",
      name: "Eiffel Tower",
      city: "Paris",
      country: "France",
      continent: "Europe",
      tier: 1,
      skyTop: "#1E1B4B",
      skyBottom: "#F472B6",
      groundHex: "#0F172A",
      sunPos: [142, 34, 14],
      sunHex: "#FDE68A",
      layers: [
         L("M90 8 L93 26 L98 54 L112 80 L124 96 H105 Q90 77 75 96 H56 L68 80 L82 54 L87 26 Z", "#1E293B"),
         L("M74 68 H106 V73 H74 Z", "#334155"),
         L("M81 48 H99 V52 H81 Z", "#334155"),
         L("M89 3 H91 V11 H89 Z", "#FDE68A"),
         L("M85 68 L90 30 L95 68 Z", "#F472B6", 0.35),
      ],
      explanation: "Built by Gustave Eiffel for the 1889 World's Fair in Paris, standing 330 meters tall.",
   },
   {
      id: "lm02",
      name: "Great Pyramids of Giza",
      city: "Giza",
      country: "Egypt",
      continent: "Africa",
      tier: 1,
      skyTop: "#7C2D12",
      skyBottom: "#FBBF24",
      groundHex: "#B45309",
      sunPos: [146, 30, 15],
      sunHex: "#FEF08A",
      layers: [
         L("M16 96 L56 44 L96 96 Z", "#D97706"),
         L("M56 44 L96 96 L72 96 Z", "#92400E"),
         L("M66 96 L114 30 L162 96 Z", "#F59E0B"),
         L("M114 30 L162 96 L128 96 Z", "#B45309"),
         L("M126 96 L150 64 L174 96 Z", "#D97706"),
         L("M150 64 L174 96 L158 96 Z", "#78350F"),
      ],
      explanation: "Built over 4,500 years ago on the Giza Plateau near Cairo, the Great Pyramid is the last surviving Ancient Wonder.",
   },
   {
      id: "lm03",
      name: "Taj Mahal",
      city: "Agra",
      country: "India",
      continent: "Asia",
      tier: 1,
      skyTop: "#1E3A8A",
      skyBottom: "#FBCFE8",
      groundHex: "#0EA5E9",
      sunPos: [36, 30, 12],
      sunHex: "#FEF9C3",
      layers: [
         // Reflecting pool shimmer
         L("M72 94 H108 L116 110 H64 Z", "#38BDF8", 0.45),
         // Four slender minarets
         L("M26 94 L29 44 H33 L36 94 Z", "#F8FAFC"),
         L("M48 94 L50 56 H53 L55 94 Z", "#E2E8F0"),
         L("M125 94 L127 56 H130 L132 94 Z", "#E2E8F0"),
         L("M144 94 L147 44 H151 L154 94 Z", "#F8FAFC"),
         // Main ivory marble mausoleum + onion dome
         L("M58 64 H122 V94 H58 Z", "#F8FAFC"),
         L("M72 64 C72 44 82 36 90 25 C98 36 108 44 108 64 Z", "#FFFFFF"),
         L("M89 17 H91 V26 H89 Z", "#F59E0B"),
         // Side domes
         L("M60 64 C60 54 66 50 69 47 C72 50 78 54 78 64 Z", "#E2E8F0"),
         L("M102 64 C102 54 108 50 111 47 C114 50 120 54 120 64 Z", "#E2E8F0"),
         // Central grand arch
         L("M80 94 V74 Q90 64 100 74 V94 Z", "#64748B"),
      ],
      explanation: "Commissioned in 1632 by Emperor Shah Jahan in Agra, India, this ivory-white marble mausoleum overlooks the Yamuna River.",
   },
   {
      id: "lm04",
      name: "Colosseum",
      city: "Rome",
      country: "Italy",
      continent: "Europe",
      tier: 1,
      skyTop: "#1E293B",
      skyBottom: "#FB923C",
      groundHex: "#44403C",
      sunPos: [148, 28, 12],
      sunHex: "#FDE68A",
      layers: [
         // Iconic stepped broken outer wall
         L("M24 94 V40 H118 L124 56 H146 L156 68 V94 Z", "#D6B88D"),
         L("M24 54 H122 V57 H24 Z", "#A68961"),
         L("M24 70 H156 V73 H24 Z", "#A68961"),
         // Signature rows of Roman arches
         L("M34 94 V80 A5 6 0 0 1 44 80 V94 Z M52 94 V80 A5 6 0 0 1 62 80 V94 Z M70 94 V80 A5 6 0 0 1 80 80 V94 Z M88 94 V80 A5 6 0 0 1 98 80 V94 Z M106 94 V80 A5 6 0 0 1 116 80 V94 Z M124 94 V80 A5 6 0 0 1 134 80 V94 Z M142 94 V80 A5 6 0 0 1 150 80 V94 Z", "#44403C"),
         L("M34 69 V61 A5 5 0 0 1 44 61 V69 Z M52 69 V61 A5 5 0 0 1 62 61 V69 Z M70 69 V61 A5 5 0 0 1 80 61 V69 Z M88 69 V61 A5 5 0 0 1 98 61 V69 Z M106 69 V61 A5 5 0 0 1 116 61 V69 Z", "#44403C"),
         L("M34 53 V45 A5 4 0 0 1 44 45 V53 Z M52 53 V45 A5 4 0 0 1 62 45 V53 Z M70 53 V45 A5 4 0 0 1 80 45 V53 Z M88 53 V45 A5 4 0 0 1 98 45 V53 Z", "#44403C"),
      ],
      explanation: "Completed in 80 AD in Rome, the Flavian Amphitheatre is the largest ancient amphitheater ever built.",
   },
   {
      id: "lm05",
      name: "Statue of Liberty",
      city: "New York",
      country: "United States",
      continent: "North America",
      tier: 1,
      skyTop: "#0C4A6E",
      skyBottom: "#38BDF8",
      groundHex: "#0F172A",
      layers: [
         // Pedestal
         L("M66 96 L72 78 H108 L114 96 Z", "#94A3B8"),
         // Robed statue body
         L("M78 78 L82 44 H98 L103 78 Z", "#5EEAD4"),
         // Raised right arm & glowing golden torch
         L("M96 48 L108 26 L113 28 L101 52 Z", "#5EEAD4"),
         L("M108 16 C113 18 115 23 111 26 C107 23 107 19 108 16 Z", "#FACC15"),
         // Head & 7-ray spiked crown
         L("M84 36 A6 6 0 1 1 96 36 A6 6 0 1 1 84 36 Z", "#5EEAD4"),
         ST("M82 32 L74 26 M85 29 L80 20 M90 28 L90 18 M95 29 L100 20 M98 32 L104 27", "#5EEAD4", 1.8),
         // Tablet in left arm
         L("M73 50 H83 V64 H73 Z", "#2DD4BF"),
      ],
      explanation: "Gifted by France to the United States in 1886, Lady Liberty's oxidized copper patina gives her iconic sea-green color.",
   },
   {
      id: "lm06",
      name: "Sydney Opera House",
      city: "Sydney",
      country: "Australia",
      continent: "Oceania",
      tier: 1,
      skyTop: "#0369A1",
      skyBottom: "#7DD3FC",
      groundHex: "#0C4A6E",
      sunPos: [148, 26, 11],
      sunHex: "#FEF08A",
      layers: [
         // Harbour podium
         L("M16 88 H164 V95 H16 Z", "#CBD5E1"),
         // Iconic interlocking billowing white shells
         L("M24 88 C30 62 46 44 64 38 C58 58 60 76 66 88 Z", "#FFFFFF"),
         L("M48 88 C58 52 78 30 100 24 C92 52 94 74 102 88 Z", "#F8FAFC"),
         L("M82 88 C94 56 112 40 132 34 C124 58 126 76 132 88 Z", "#FFFFFF"),
         L("M118 88 C126 66 138 56 154 52 C148 68 150 80 154 88 Z", "#E2E8F0"),
         L("M58 88 L64 56 L78 88 Z", "#334155", 0.55),
         L("M95 88 L102 48 L116 88 Z", "#334155", 0.55),
      ],
      explanation: "Designed by Jørn Utzon on Sydney Harbour, its interlocking white precast shells resemble wind-filled sails.",
   },
   {
      id: "lm07",
      name: "Big Ben (Elizabeth Tower)",
      city: "London",
      country: "United Kingdom",
      continent: "Europe",
      tier: 1,
      skyTop: "#1E293B",
      skyBottom: "#94A3B8",
      groundHex: "#0F172A",
      layers: [
         // Westminster palace low wing
         L("M18 76 H162 V96 H18 Z", "#927858"),
         // Main Gothic clock tower shaft
         L("M72 34 H108 V96 H72 Z", "#C8A97E"),
         // Stepped spire roof
         L("M70 34 L90 7 L110 34 Z", "#334155"),
         L("M89 3 H91 V10 H89 Z", "#FACC15"),
         // Glowing circular clock dial
         L("M78 52 A12 12 0 1 1 102 52 A12 12 0 1 1 78 52 Z", "#FEF9C3"),
         ST("M90 52 L90 44 M90 52 L97 52", "#0F172A", 2.2),
         // Gothic ribs
         ST("M79 68 V94 M86 68 V94 M94 68 V94 M101 68 V94", "#785D3B", 1.5),
      ],
      explanation: "Officially the Elizabeth Tower at Westminster, London — 'Big Ben' is actually the giant 13.7-ton Great Bell inside.",
   },
   {
      id: "lm08",
      name: "Christ the Redeemer",
      city: "Rio de Janeiro",
      country: "Brazil",
      continent: "South America",
      tier: 1,
      skyTop: "#0284C7",
      skyBottom: "#FDE68A",
      groundHex: "#14532D",
      layers: [
         // Corcovado mountain peak
         L("M12 108 Q56 64 90 60 Q124 64 168 108 Z", "#166534"),
         L("M48 108 Q76 74 90 68 Q104 74 132 108 Z", "#15803D"),
         // Pedestal
         L("M81 56 H99 V66 H81 Z", "#CBD5E1"),
         // Outstretched Art Deco statue silhouette
         L("M52 28 H128 V35 H97 V56 H83 V35 H52 Z", "#F8FAFC"),
         L("M85 21 A5 5 0 1 1 95 21 A5 5 0 1 1 85 21 Z", "#F8FAFC"),
      ],
      explanation: "Perched 710 meters atop Mount Corcovado in Rio de Janeiro, Brazil, with an iconic 28-meter arm span.",
   },
   {
      id: "lm09",
      name: "Leaning Tower of Pisa",
      city: "Pisa",
      country: "Italy",
      continent: "Europe",
      tier: 1,
      skyTop: "#0369A1",
      skyBottom: "#BAE6FD",
      groundHex: "#15803D",
      layers: [
         // Tilted 8-story marble cylinder
         L("M74 96 L88 24 L118 29 L104 96 Z", "#F8FAFC"),
         L("M94 25 L97 14 L113 17 L111 28 Z", "#E2E8F0"),
         // Horizontal gallery bands along tilt
         ST("M86 35 L116 40 M84 46 L114 51 M81 57 L111 62 M79 68 L109 73 M77 79 L107 84", "#94A3B8", 2.4),
      ],
      explanation: "Built on soft marshy clay in Pisa, Italy, the freestanding cathedral bell tower began tilting during construction in the 12th century.",
   },
   {
      id: "lm10",
      name: "Burj Khalifa",
      city: "Dubai",
      country: "United Arab Emirates",
      continent: "Asia",
      tier: 1,
      skyTop: "#0F172A",
      skyBottom: "#F97316",
      groundHex: "#1E293B",
      layers: [
         // Neighboring low skyline
         L("M24 72 H42 V96 H24 Z M136 68 H156 V96 H136 Z M46 80 H60 V96 H46 Z M120 78 H132 V96 H120 Z", "#334155"),
         // Soaring stepped setback spire
         L("M89 4 H91 V18 H93 V34 H96 V50 H100 V66 H105 V80 H112 V96 H68 V80 H75 V66 H80 V50 H84 V34 H87 V18 H89 Z", "#E2E8F0"),
         L("M90 4 H91 V96 H90 Z", "#38BDF8", 0.6),
         ST("M84 42 H96 M80 58 H100 M75 74 H105 M70 88 H110", "#94A3B8", 1.2),
      ],
      explanation: "Soaring 828 meters over Dubai, the Burj Khalifa has been the world's tallest building since 2009.",
   },
   {
      id: "lm11",
      name: "Golden Gate Bridge",
      city: "San Francisco",
      country: "United States",
      continent: "North America",
      tier: 1,
      skyTop: "#0369A1",
      skyBottom: "#FDBA74",
      groundHex: "#0C4A6E",
      sunPos: [90, 42, 16],
      sunHex: "#FEF08A",
      layers: [
         // Twin Art Deco International Orange towers
         L("M46 22 H56 V94 H46 Z M124 22 H134 V94 H124 Z", "#C2410C"),
         L("M49 32 H53 V44 H49 Z M49 52 H53 V66 H49 Z M127 32 H131 V44 H127 Z M127 52 H131 V66 H127 Z", "#FDBA74"),
         // Roadway deck
         L("M10 72 H170 V78 H10 Z", "#9A3412"),
         // Sweeping catenary cables
         ST("M10 72 Q30 56 51 24 Q90 88 129 24 Q150 56 170 72", "#EA580C", 3),
         ST("M68 54 V72 M80 64 V72 M90 66 V72 M100 64 V72 M112 54 V72", "#FB923C", 1.2),
      ],
      explanation: "Painted 'International Orange' to stand out in San Francisco Bay fog, this iconic suspension bridge opened in 1937.",
   },
   {
      id: "lm12",
      name: "Stonehenge",
      city: "Wiltshire",
      country: "United Kingdom",
      continent: "Europe",
      tier: 1,
      skyTop: "#312E81",
      skyBottom: "#A78BFA",
      groundHex: "#166534",
      sunPos: [90, 38, 16],
      sunHex: "#FDE68A",
      layers: [
         // Iconic prehistoric trilithon megaliths
         L("M24 58 H62 V66 H24 Z M28 66 H40 V94 H28 Z M46 66 H58 V94 H46 Z", "#64748B"),
         L("M66 42 H114 V52 H66 Z M71 52 H85 V94 H71 Z M95 52 H109 V94 H95 Z", "#475569"),
         L("M118 56 H156 V64 H118 Z M122 64 H134 V94 H122 Z M140 64 H152 V94 H140 Z", "#64748B"),
      ],
      explanation: "Erected in Wiltshire, England around 2500 BC, Stonehenge aligns dramatically with the summer and winter solstices.",
   },
   {
      id: "lm13",
      name: "Mount Fuji",
      city: "Honshu",
      country: "Japan",
      continent: "Asia",
      tier: 1,
      skyTop: "#1E3A8A",
      skyBottom: "#FDA4AF",
      groundHex: "#0F172A",
      sunPos: [138, 28, 13],
      sunHex: "#EF4444",
      layers: [
         // Symmetrical volcanic cone
         L("M14 96 L78 28 H102 L166 96 Z", "#334155"),
         // Iconic jagged snowcap
         L("M78 28 H102 L119 48 L108 44 L98 52 L90 45 L80 53 L71 45 L61 48 Z", "#F8FAFC"),
         // Foreground crimson Torii gate
         L("M44 74 H82 V78 H44 Z M48 81 H78 V84 H48 Z M52 78 H56 V96 H52 Z M70 78 H74 V96 H70 Z", "#DC2626"),
      ],
      explanation: "Japan's highest peak (3,776 m) is a sacred snow-capped stratovolcano revered in art and culture.",
   },
   {
      id: "lm14",
      name: "Great Wall of China",
      city: "Beijing",
      country: "China",
      continent: "Asia",
      tier: 1,
      skyTop: "#1E3A8A",
      skyBottom: "#FDE68A",
      groundHex: "#14532D",
      layers: [
         // Mountain ridges
         L("M0 108 L46 46 L94 74 L142 36 L180 76 V108 Z", "#166534"),
         // Winding stone rampart wall
         L("M10 92 Q50 56 90 70 Q126 82 162 44 L168 52 Q128 94 88 80 Q50 68 18 102 Z", "#D6D3D1"),
         // Square fortified watchtowers
         L("M42 46 H58 V66 H42 Z M136 32 H152 V52 H136 Z", "#A8A29E"),
         L("M46 54 H50 V60 H46 Z M52 54 H55 V60 H52 Z M140 40 H144 V46 H140 Z", "#44403C"),
      ],
      explanation: "Stretching over 21,000 km across northern China's mountain ridges, built across multiple imperial dynasties.",
   },
   {
      id: "lm15",
      name: "Machu Picchu",
      city: "Cusco Region",
      country: "Peru",
      continent: "South America",
      tier: 2,
      skyTop: "#0369A1",
      skyBottom: "#A7F3D0",
      groundHex: "#14532D",
      layers: [
         // Iconic Huayna Picchu peak rising behind
         L("M96 92 L126 18 L156 92 Z", "#15803D"),
         L("M40 94 L68 48 L98 94 Z", "#166534"),
         // Stepped Inca agricultural terraces
         L("M20 74 H104 V80 H20 Z M26 82 H112 V88 H26 Z M32 90 H122 V96 H32 Z", "#65A30D"),
         // Dry-stone Inca gabled ruins
         L("M40 62 L50 52 L60 62 V74 H40 Z M66 60 L76 50 L86 60 V74 H66 Z", "#D6D3D1"),
      ],
      explanation: "This 15th-century Incan citadel sits 2,430 meters high in Peru's Andes Mountains beneath Huayna Picchu peak.",
   },
   {
      id: "lm16",
      name: "Petra (Al-Khazneh)",
      city: "Ma'an",
      country: "Jordan",
      continent: "Asia",
      tier: 2,
      skyTop: "#7C2D12",
      skyBottom: "#FB923C",
      groundHex: "#78350F",
      layers: [
         // Canyon cliff walls framing the rose-red facade
         L("M0 0 H42 V100 H0 Z M138 0 H180 V100 H138 Z", "#431407"),
         // Carved Nabataean rose sandstone Treasury
         L("M48 24 H132 V96 H48 Z", "#E07A5F"),
         L("M58 46 L90 32 L122 46 Z", "#F2A68D"),
         L("M82 22 A8 8 0 1 1 98 22 V34 H82 Z", "#F2A68D"),
         // Classical columns & dark portal
         L("M56 50 H62 V96 H56 Z M72 50 H78 V96 H72 Z M102 50 H108 V96 H102 Z M118 50 H124 V96 H118 Z", "#FDBA74"),
         L("M83 68 H97 V96 H83 Z", "#29150E"),
      ],
      explanation: "Carved straight into rose-red sandstone cliffs in southern Jordan by the Nabataeans over 2,000 years ago.",
   },
   {
      id: "lm17",
      name: "Parthenon",
      city: "Athens",
      country: "Greece",
      continent: "Europe",
      tier: 2,
      skyTop: "#0284C7",
      skyBottom: "#E0F2FE",
      groundHex: "#78716C",
      layers: [
         // Acropolis rocky plateau
         L("M14 88 H166 V102 H14 Z", "#A8A29E"),
         // Stepped marble stylobate
         L("M28 82 H152 V88 H28 Z", "#E2E8F0"),
         // Triangular Doric pediment & entablature
         L("M28 42 L90 22 L152 42 Z", "#F8FAFC"),
         L("M30 42 H150 V49 H30 Z", "#CBD5E1"),
         // Eight fluted Doric columns
         L("M34 49 H42 V82 H34 Z M49 49 H57 V82 H49 Z M64 49 H72 V82 H64 Z M79 49 H87 V82 H79 Z M93 49 H101 V82 H93 Z M108 49 H116 V82 H108 Z M123 49 H131 V82 H123 Z M138 49 H146 V82 H138 Z", "#F8FAFC"),
      ],
      explanation: "Dedicated to the goddess Athena atop the Acropolis of Athens in 438 BC, the pinnacle of classical Doric architecture.",
   },
   {
      id: "lm18",
      name: "Chichen Itza",
      city: "Yucatán",
      country: "Mexico",
      continent: "North America",
      tier: 2,
      skyTop: "#0369A1",
      skyBottom: "#FDE047",
      groundHex: "#15803D",
      layers: [
         // 9-tier stepped Maya pyramid (El Castillo)
         L("M24 94 H156 V84 H32 V74 H40 V64 H48 V54 H56 V44 H64 V36 H116 V44 H124 V54 H132 V64 H140 V74 H148 V84 H156 Z", "#D6C6A5"),
         // Top temple sanctuary
         L("M74 22 H106 V36 H74 Z", "#E7DCC4"),
         L("M84 27 H96 V36 H84 Z", "#44403C"),
         // Central grand stairway
         L("M80 36 H100 L108 94 H72 Z", "#B5A382"),
      ],
      explanation: "The Temple of Kukulcán in Yucatán, Mexico has 365 steps — one for each day of the solar year.",
   },
   {
      id: "lm19",
      name: "Petronas Twin Towers",
      city: "Kuala Lumpur",
      country: "Malaysia",
      continent: "Asia",
      tier: 2,
      skyTop: "#0F172A",
      skyBottom: "#38BDF8",
      groundHex: "#1E293B",
      layers: [
         // Left & right gleaming twin spires
         L("M52 96 V36 L58 26 L62 12 L64 6 L66 12 L70 26 L76 36 V96 Z", "#CBD5E1"),
         L("M104 96 V36 L110 26 L114 12 L116 6 L118 12 L122 26 L128 36 V96 Z", "#CBD5E1"),
         // Iconic double-decker Skybridge connecting floors 41–42
         L("M76 56 H104 V62 H76 Z", "#38BDF8"),
         ST("M76 62 L90 74 L104 62", "#94A3B8", 2),
      ],
      explanation: "Towering 452 meters in Kuala Lumpur, Malaysia, they remain the tallest twin skyscrapers in the world.",
   },
   {
      id: "lm20",
      name: "Marina Bay Sands",
      city: "Singapore",
      country: "Singapore",
      continent: "Asia",
      tier: 2,
      skyTop: "#1E1B4B",
      skyBottom: "#38BDF8",
      groundHex: "#0C4A6E",
      layers: [
         // Three sweeping hotel towers
         L("M42 94 L48 40 H62 L66 94 Z", "#E2E8F0"),
         L("M78 94 L82 40 H98 L102 94 Z", "#F8FAFC"),
         L("M114 94 L118 40 H132 L138 94 Z", "#E2E8F0"),
         // Iconic cantilevered boat-shaped SkyPark
         L("M24 34 H158 Q144 43 130 42 H36 Q28 41 24 34 Z", "#38BDF8"),
      ],
      explanation: "Singapore's iconic waterfront resort features three 55-story towers crowned by a 340-meter SkyPark infinity pool.",
   },
   {
      id: "lm21",
      name: "Tower Bridge",
      city: "London",
      country: "United Kingdom",
      continent: "Europe",
      tier: 1,
      skyTop: "#1E3A8A",
      skyBottom: "#93C5FD",
      groundHex: "#0C4A6E",
      layers: [
         // Twin Victorian Gothic towers
         L("M50 32 L58 18 L66 32 V94 H50 Z M114 32 L122 18 L130 32 V94 H114 Z", "#D6C6A5"),
         // Upper twin walkways
         L("M66 36 H114 V44 H66 Z", "#38BDF8"),
         // Suspension spans & raised bascule road decks
         ST("M12 72 Q32 58 50 38 M130 38 Q148 58 168 72", "#38BDF8", 3),
         L("M10 72 H50 V78 H10 Z M130 72 H170 V78 H130 Z", "#38BDF8"),
         L("M66 74 L86 58 L89 63 L66 79 Z M114 74 L94 58 L91 63 L114 79 Z", "#60A5FA"),
      ],
      explanation: "Opened in 1894 over the River Thames in London — often mistaken for London Bridge, its twin bascules lift for tall ships.",
   },
   {
      id: "lm22",
      name: "Saint Basil's Cathedral",
      city: "Moscow",
      country: "Russia",
      continent: "Europe",
      tier: 2,
      skyTop: "#1E1B4B",
      skyBottom: "#60A5FA",
      groundHex: "#334155",
      layers: [
         // Base brick cathedral
         L("M42 66 H138 V96 H42 Z", "#DC2626"),
         // Central tent spire
         L("M78 66 L90 14 L102 66 Z", "#F8FAFC"),
         L("M87 10 A3 4 0 1 1 93 10 Z", "#FACC15"),
         // Signature colorful onion domes
         L("M48 66 C48 50 56 46 60 36 C64 46 72 50 72 66 Z", "#22C55E"),
         L("M108 66 C108 50 116 46 120 36 C124 46 132 50 132 66 Z", "#3B82F6"),
         L("M66 66 C66 54 72 50 75 43 C78 50 84 54 84 66 Z", "#FACC15"),
         L("M96 66 C96 54 102 50 105 43 C108 50 114 54 114 66 Z", "#EC4899"),
      ],
      explanation: "Standing on Moscow's Red Square since 1561, famed for its brightly colored flame-like onion domes.",
   },
   {
      id: "lm23",
      name: "Arc de Triomphe",
      city: "Paris",
      country: "France",
      continent: "Europe",
      tier: 2,
      skyTop: "#1E3A8A",
      skyBottom: "#FDBA74",
      groundHex: "#334155",
      layers: [
         L("M46 28 H134 V96 H108 V64 A18 18 0 0 0 72 64 V96 H46 Z", "#E7DCC4"),
         L("M42 24 H138 V32 H42 Z", "#D6C6A5"),
         L("M44 46 H136 V50 H44 Z", "#B5A382"),
      ],
      explanation: "Commissioned by Napoleon in 1806 at the western end of the Champs-Élysées in Paris.",
   },
   {
      id: "lm24",
      name: "Brandenburg Gate",
      city: "Berlin",
      country: "Germany",
      continent: "Europe",
      tier: 2,
      skyTop: "#1E293B",
      skyBottom: "#F59E0B",
      groundHex: "#334155",
      layers: [
         L("M34 38 H146 V48 H34 Z", "#E7DCC4"),
         L("M72 26 H108 V38 H72 Z", "#D6C6A5"),
         L("M82 18 H98 V26 H82 Z", "#34D399"),
         // Six neoclassical columns
         L("M40 48 H48 V96 H40 Z M58 48 H66 V96 H58 Z M76 48 H84 V96 H76 Z M96 48 H104 V96 H96 Z M114 48 H122 V96 H114 Z M132 48 H140 V96 H132 Z", "#F5EFE0"),
      ],
      explanation: "Built in 1791 in Berlin and topped by the bronze Quadriga chariot, it became the defining symbol of German reunification.",
   },
   {
      id: "lm25",
      name: "Moai Statues (Easter Island)",
      city: "Rapa Nui",
      country: "Chile",
      continent: "South America",
      tier: 2,
      skyTop: "#0369A1",
      skyBottom: "#FDBA74",
      groundHex: "#15803D",
      layers: [
         // Three iconic carved volcanic stone heads in profile
         L("M36 96 L40 50 L54 44 L64 46 L66 64 L71 74 L65 78 L66 96 Z", "#64748B"),
         L("M74 96 L80 34 L98 26 L112 30 L114 54 L122 68 L113 73 L115 96 Z", "#94A3B8"),
         L("M126 96 L130 56 L142 50 L150 54 L152 70 L157 78 L151 82 L152 96 Z", "#475569"),
         L("M95 44 H110 V49 H95 Z", "#334155"),
      ],
      explanation: "Nearly 1,000 monolithic volcanic tuff statues carved by the Rapa Nui people on remote Easter Island (Chile).",
   },
   {
      id: "lm26",
      name: "Angkor Wat",
      city: "Siem Reap",
      country: "Cambodia",
      continent: "Asia",
      tier: 2,
      skyTop: "#7C2D12",
      skyBottom: "#FBBF24",
      groundHex: "#0F172A",
      layers: [
         L("M24 78 H156 V96 H24 Z", "#57534E"),
         // Five lotus-bud Khmer prang towers
         L("M38 78 L46 48 L54 78 Z", "#78716C"),
         L("M58 78 L68 38 L78 78 Z", "#A8A29E"),
         L("M78 78 L90 18 L102 78 Z", "#D6D3D1"),
         L("M102 78 L112 38 L122 78 Z", "#A8A29E"),
         L("M126 78 L134 48 L142 78 Z", "#78716C"),
      ],
      explanation: "Built in the 12th century in Cambodia, Angkor Wat is the largest religious monument on Earth — and appears on Cambodia's flag.",
   },
   {
      id: "lm27",
      name: "Zuma Rock",
      city: "Niger State (near Abuja)",
      country: "Nigeria",
      continent: "Africa",
      tier: 1,
      skyTop: "#0284C7",
      skyBottom: "#FDE68A",
      groundHex: "#15803D",
      sunPos: [148, 28, 12],
      sunHex: "#FEF08A",
      layers: [
         // Massive towering igneous inselberg monolith rising dramatically over plains
         L("M22 96 C26 62 34 26 56 22 C76 18 110 20 128 28 C144 36 154 66 160 96 Z", "#57534E"),
         // Iconic vertical granite striations & subtle natural "face" shadow contour
         L("M54 24 C66 48 64 74 60 96 H74 C76 70 78 46 72 22 Z", "#44403C", 0.6),
         L("M96 22 C102 48 106 72 110 96 H124 C118 68 114 44 108 24 Z", "#78716C", 0.45),
         // Abuja-Kaduna highway sweeping past base
         L("M16 108 Q90 92 164 108 H134 Q90 98 46 108 Z", "#1E293B"),
      ],
      explanation: "Rising 300 meters above the plains just north of Abuja, Nigeria, Zuma Rock is nicknamed the 'Gateway to Abuja' and appears on the ₦100 note.",
   },
   {
      id: "lm28",
      name: "Table Mountain",
      city: "Cape Town",
      country: "South Africa",
      continent: "Africa",
      tier: 2,
      skyTop: "#0369A1",
      skyBottom: "#7DD3FC",
      groundHex: "#0C4A6E",
      layers: [
         // Iconic razor-flat plateau flanked by Devil's Peak and Lion's Head
         L("M10 94 L32 54 L46 66 L54 38 H128 L138 64 L154 48 L172 94 Z", "#475569"),
         // Famous "tablecloth" white cloud draping the flat summit
         L("M52 34 Q72 28 92 33 Q112 28 130 35 Q128 44 114 43 Q92 46 70 43 Q54 44 52 34 Z", "#F8FAFC", 0.9),
      ],
      explanation: "Overlooking Cape Town, South Africa, its 3 km flat sandstone plateau is frequently draped by a dramatic white 'tablecloth' cloud.",
   },
   {
      id: "lm29",
      name: "Empire State Building",
      city: "New York",
      country: "United States",
      continent: "North America",
      tier: 1,
      skyTop: "#0F172A",
      skyBottom: "#6366F1",
      groundHex: "#1E293B",
      layers: [
         L("M89 6 H91 V22 H89 Z", "#FACC15"),
         L("M84 22 H96 V34 H84 Z", "#CBD5E1"),
         L("M78 34 H102 V50 H78 Z", "#E2E8F0"),
         L("M70 50 H110 V76 H70 Z", "#CBD5E1"),
         L("M62 76 H118 V96 H62 Z", "#94A3B8"),
         ST("M78 54 V94 M86 38 V94 M94 38 V94 M102 54 V94", "#475569", 1.5),
      ],
      explanation: "Completed in just 410 days in 1931 in Midtown Manhattan, New York, this Art Deco icon held the world height record for nearly 40 years.",
   },
   {
      id: "lm30",
      name: "CN Tower",
      city: "Toronto",
      country: "Canada",
      continent: "North America",
      tier: 2,
      skyTop: "#0C4A6E",
      skyBottom: "#38BDF8",
      groundHex: "#0F172A",
      layers: [
         L("M89 6 H91 V26 H89 Z", "#F8FAFC"),
         L("M86 24 H94 V30 H86 Z", "#EF4444"),
         L("M84 30 L80 96 H100 L96 30 Z", "#CBD5E1"),
         // Signature saucer-shaped SkyPod observation deck
         L("M72 38 Q90 32 108 38 Q108 48 90 50 Q72 48 72 38 Z", "#F8FAFC"),
         L("M74 41 H106 V44 H74 Z", "#0EA5E9"),
      ],
      explanation: "Rising 553 meters above Toronto's Lake Ontario waterfront, Canada's CN Tower was the world's tallest freestanding structure for 32 years.",
   },
   {
      id: "lm31",
      name: "Space Needle",
      city: "Seattle",
      country: "United States",
      continent: "North America",
      tier: 2,
      skyTop: "#1E1B4B",
      skyBottom: "#38BDF8",
      groundHex: "#0F172A",
      layers: [
         L("M89 10 H91 V28 H89 Z", "#F8FAFC"),
         // Flying-saucer top house
         L("M58 32 Q90 20 122 32 Q118 42 90 44 Q62 42 58 32 Z", "#F8FAFC"),
         L("M64 33 H116 V37 H64 Z", "#38BDF8"),
         // Hourglass tripod steel legs
         ST("M74 42 Q86 64 68 96 M106 42 Q94 64 112 96 M90 44 V96", "#CBD5E1", 3.5),
      ],
      explanation: "Built for the 1962 World's Fair in Seattle, Washington, its futuristic flying-saucer deck rotates 360°.",
   },
   {
      id: "lm32",
      name: "Sagrada Família",
      city: "Barcelona",
      country: "Spain",
      continent: "Europe",
      tier: 2,
      skyTop: "#1E3A8A",
      skyBottom: "#FDBA74",
      groundHex: "#334155",
      layers: [
         L("M48 68 H132 V96 H48 Z", "#D6B88D"),
         // Four iconic tall sculpted tapered spires
         L("M56 70 L62 24 L68 70 Z", "#E7CBA0"),
         L("M72 70 L80 14 L88 70 Z", "#F3DEC0"),
         L("M92 70 L100 14 L108 70 Z", "#F3DEC0"),
         L("M112 70 L118 24 L124 70 Z", "#E7CBA0"),
         L("M78 96 V76 Q90 66 102 76 V96 Z", "#57534E"),
      ],
      explanation: "Antoni Gaudí's towering modernist basilica in Barcelona has been under construction since 1882.",
   },
   {
      id: "lm33",
      name: "Louvre Pyramid",
      city: "Paris",
      country: "France",
      continent: "Europe",
      tier: 2,
      skyTop: "#0F172A",
      skyBottom: "#60A5FA",
      groundHex: "#1E293B",
      layers: [
         // Historic Palais du Louvre backdrop
         L("M14 58 H166 V96 H14 Z", "#64748B", 0.55),
         // Luminous glass-and-metal diamond pyramid
         L("M40 96 L90 32 L140 96 Z", "#38BDF8", 0.72),
         ST("M40 96 L90 32 L140 96 M65 64 H115 M52 80 H128 M90 32 L72 96 M90 32 L108 96", "#F8FAFC", 1.5),
      ],
      explanation: "Designed by I. M. Pei in 1989 in Paris, the 21-meter glass pyramid serves as the iconic entrance to the Louvre Museum.",
   },
   {
      id: "lm34",
      name: "Hagia Sophia",
      city: "Istanbul",
      country: "Turkey",
      continent: "Asia",
      tier: 2,
      skyTop: "#1E1B4B",
      skyBottom: "#FB923C",
      groundHex: "#334155",
      layers: [
         // Four slender Ottoman minarets
         L("M24 96 L27 26 L30 96 Z M40 96 L43 34 L46 96 Z M134 96 L137 34 L140 96 Z M150 96 L153 26 L156 96 Z", "#F5EFE0"),
         // Grand Byzantine main dome & buttressed walls
         L("M52 60 H128 V96 H52 Z", "#E07A5F"),
         L("M60 60 A30 24 0 0 1 120 60 Z", "#94A3B8"),
         L("M48 70 A16 14 0 0 1 78 70 Z M102 70 A16 14 0 0 1 132 70 Z", "#64748B"),
      ],
      explanation: "Built in 537 AD in Istanbul, Turkey, its massive pendentive dome revolutionized world architecture.",
   },
   {
      id: "lm35",
      name: "Washington Monument",
      city: "Washington, D.C.",
      country: "United States",
      continent: "North America",
      tier: 1,
      skyTop: "#0284C7",
      skyBottom: "#BAE6FD",
      groundHex: "#15803D",
      layers: [
         // Reflecting pool
         L("M66 94 H114 L126 110 H54 Z", "#38BDF8", 0.55),
         // Iconic tapered marble obelisk
         L("M82 94 L86 24 L90 12 L94 24 L98 94 Z", "#F8FAFC"),
         L("M90 12 L94 24 L98 94 H90 Z", "#CBD5E1"),
      ],
      explanation: "Standing 169 meters on the National Mall in Washington, D.C., it is the world's tallest stone obelisk.",
   },
   {
      id: "lm36",
      name: "Lotus Temple",
      city: "New Delhi",
      country: "India",
      continent: "Asia",
      tier: 3,
      skyTop: "#1E3A8A",
      skyBottom: "#F9A8D4",
      groundHex: "#0EA5E9",
      layers: [
         // Blooming layered white marble lotus petals
         L("M34 92 Q42 54 66 56 Q56 78 58 92 Z", "#E2E8F0"),
         L("M146 92 Q138 54 114 56 Q124 78 122 92 Z", "#E2E8F0"),
         L("M52 92 Q62 42 84 42 Q76 70 76 92 Z", "#F8FAFC"),
         L("M128 92 Q118 42 96 42 Q104 70 104 92 Z", "#F8FAFC"),
         L("M72 92 Q80 34 90 26 Q100 34 108 92 Z", "#FFFFFF"),
      ],
      explanation: "Completed in 1986 in New Delhi, India, this Bahá'í House of Worship is formed from 27 free-standing marble petals.",
   },
];

const LANDMARK_BY_ID = new Map<string, LandmarkEntry>(
   LANDMARKS_CATALOG.map((l) => [l.id, l]),
);

export function getLandmarkById(id: string): LandmarkEntry | undefined {
   return LANDMARK_BY_ID.get(id);
}

export type LandmarkTokenMode = "day" | "night" | "mono";

export interface ParsedLandmarkToken {
   id: string;
   mode: LandmarkTokenMode;
}

export function buildLandmarkToken(id: string, mode: LandmarkTokenMode = "day"): string {
   return mode === "day" ? `landmark:${id}` : `landmark:${id}:${mode}`;
}

export function parseLandmarkToken(token: string | undefined | null): ParsedLandmarkToken | null {
   if (!token || !token.startsWith("landmark:")) return null;
   const parts = token.slice(9).split(":");
   const id = parts[0]?.trim();
   if (!id) return null;
   const mode: LandmarkTokenMode =
      parts[1] === "night" || parts[1] === "mono" ? parts[1] : "day";
   return { id, mode };
}
