// Guest questionnaires, one per package (copied from the printed forms).
// Each form: title, sections[{ heading?, items[] }], and the wording of the "recommend" question.
// Answers are saved by item text, so keep item texts stable once guests have answered.

export const RATINGS = [
  { value: "very_good", label: "Very Good", cls: "bg-emerald-600 text-white border-emerald-600" },
  { value: "good", label: "Good", cls: "bg-amber-500 text-white border-amber-500" },
  { value: "poor", label: "Poor", cls: "bg-rose-600 text-white border-rose-600" },
];

const RECOMMEND = "Would you recommend Alam Bali Santhi to your friend and crew?";
const RECOMMEND_FAMILY = "Would you recommend Alam Bali Santhi to your friend and Family?";

// Shared blocks
const PENIDA_TRANSFER = [
  "Pick-up service",
  "Safety on boat transfer",
  "Cleanliness of boat transfer",
  "Service on boat/boat transfer",
];
const PENIDA_ROAD = ["Car at Nusa Penida", "Attitude of the driver"];
const PENIDA_LUNCH = ["Variety of lunch", "Restaurant Environment", "Service in general"];

const exoticSnorkel = {
  heading: "A. SNORKELING TOUR",
  items: [
    "Cleanliness of the boat snorkeling",
    "Cleanliness of snorkeling equipment",
    "Variety of the lunch at Beach Club",
    "Beach Club Environments",
    "Cleanliness of the toilet and shower",
  ],
};
const exoticHead = { items: ["Pick-up service", "Boat transfer safety", "Cleanliness of the boat"] };
const exoticTail = { items: ["Car at Nusa Penida", "Attitude of the driver", "Service in general"] };

export const FORMS = {
  exotic: {
    label: "Exotic of Nusa Penida",
    title: "EXOTIC OF NUSA PENIDA PACKAGE QUESTIONNAIRE",
    recommend: RECOMMEND,
    sections: [
      exoticHead,
      exoticSnorkel,
      { heading: "B. PENIDA WEST TOUR", items: ["Kelingking Beach", "Broken Beach", "Angel Billabong"] },
      exoticTail,
    ],
  },
  exotic_crystal: {
    label: "Exotic - Kelingking & Crystal Bay",
    title: "EXOTIC OF NUSA PENIDA PACKAGE QUESTIONNAIRE",
    recommend: RECOMMEND,
    sections: [
      exoticHead,
      exoticSnorkel,
      { heading: "B. PENIDA WEST TOUR", items: ["Kelingking Beach", "Crystal Bay"] },
      exoticTail,
    ],
  },
  pontoon: {
    label: "Pontoon of Nusa Penida",
    title: "PONTOON OF NUSA PENIDA PACKAGE QUESTIONNAIRE",
    recommend: RECOMMEND,
    sections: [
      { items: ["Pick-up service", "Boat transfer safety", "Cleanliness of the boat"] },
      { heading: "A. SNORKELING TOUR", items: ["Cleanliness of the Snorkeling Equipment", "Cleanliness of the Toilet and Shower"] },
      { heading: "B. PENIDA WEST TOUR", items: ["Kelingking Beach", "Broken Beach", "Angel Billabong", "Crystal Bay"] },
      { items: ["Car at Nusa Penida", "Attitude of the driver", "Restaurant Environtment", "Variety of Lunch", "Service in general"] },
    ],
  },
  snorkeling: {
    label: "Snorkeling of Nusa Penida",
    title: "SNORKELING OF NUSA PENIDA PACKAGE QUESTIONNAIRE",
    recommend: RECOMMEND,
    sections: [
      {
        items: [
          "Pick-up service",
          "Boat transfer safety",
          "Cleanliness of the boat transfer",
          "Cleanliness of the boat snorkeling",
          "Cleanliness of snorkeling equipment",
          "Performance of snorkeling guide",
          "The crew attitude",
          "Variety of lunch menu",
          "Beach Club Environments",
          "Cleanliness of the toilet and shower",
        ],
      },
    ],
  },
  east: {
    label: "Penida East Tour",
    title: "PENIDA EAST TOUR QUESTIONNAIRE",
    recommend: RECOMMEND,
    sections: [
      { items: ["Pick-up service", "Safety on boat transfer", "Cleanliness of boat transfer", "Service on boat/boat transfer"] },
      { heading: "PENIDA EAST TOUR", items: ["Atuh Beach", "Diamond Beach", "Tree House", "Thousand Island"] },
      { items: [...PENIDA_ROAD, ...PENIDA_LUNCH] },
    ],
  },
  east_telletubies: {
    label: "Penida East Tour + Telletubies Hill",
    title: "PENIDA EAST TOUR QUESTIONNAIRE",
    recommend: RECOMMEND,
    sections: [
      { items: ["Pick-up service", "Safety on boat transfer", "Cleanliness of boat transfer", "Service on boat/boat transfer"] },
      { heading: "PENIDA EAST TOUR", items: ["Atuh Beach", "Diamond Beach", "Tree House", "Thousand Island", "Telletubies Hill"] },
      { items: [...PENIDA_ROAD, ...PENIDA_LUNCH] },
    ],
  },
  west: {
    label: "Penida West Tour",
    title: "PENIDA WEST TOUR QUESTIONNAIRE",
    recommend: RECOMMEND,
    sections: [
      { items: PENIDA_TRANSFER },
      { heading: "PENIDA WEST TOUR", items: ["Crystal Bay", "Broken Beach", "Angel Billabong", "Kelingking Beach"] },
      { items: [...PENIDA_ROAD, ...PENIDA_LUNCH] },
    ],
  },
  combination4: {
    label: "Combination (4 places)",
    title: "COMBINATION GUEST QUESTIONNAIRE",
    recommend: RECOMMEND,
    sections: [
      { items: ["Pick-up service", "Safety on boat transfer", "Cleanliness on board transfer", "Service on board/boat transfer"] },
      { heading: "PENIDA EAST N WEST TOUR", items: ["Diamond Beach", "Atuh Beach", "Angel Billabong", "Broken Beach"] },
      { items: [...PENIDA_ROAD, "Variety of lunch", "Restaurant Environment", "Service in General"] },
    ],
  },
  combination_kelingking: {
    label: "Combination with Kelingking",
    title: "COMBINATION TOUR GUEST QUESTIONNAIRE",
    recommend: RECOMMEND,
    sections: [
      { items: ["Pick-up service", "Safety on boat transfer", "Cleanliness on board transfer (Sanur-Penida)", "Service on board/boat transfer"] },
      { heading: "PENIDA COMBINATION TOUR", items: ["Atuh Beach", "Diamond Beach", "Angel Billabong", "Broken Beach", "Kelingking Beach"] },
      { items: [...PENIDA_ROAD, "Variety of lunch", "Environment at Restaurant", "Service in general"] },
    ],
  },
  lembongan: {
    label: "Day Cruise Lembongan",
    title: "DAYCRUISE LEMBONGAN PACKAGE QUESTIONNAIRE",
    recommend: RECOMMEND_FAMILY,
    sections: [
      { items: ["Pick-up service", "Boat transfer safety", "Cleanliness of the boat"] },
      {
        heading: "A. DAYCRUISE WATERSPORT",
        items: ["Cleanliness of the Snorkeling Equipment", "Cleanliness of the Toilet and Shower", "Service Staff at watersport", "Banana", "Canoe"],
      },
      { heading: "B. LEMBONGAN LAND TOUR", items: ["Devil Tear", "Yellow Bridge", "Seaweed"] },
      { items: ["Car at Nusa Lembongan", "Attitude of the driver", "Restaurant Environtment", "Variety of Lunch", "Service in general"] },
    ],
  },
};

export const FORM_KEYS = Object.keys(FORMS);

// Pick the form that matches a booking's package text. The guide can still change it in the form.
export function formForPackage(pkg) {
  const t = String(pkg || "").toLowerCase();
  if (!t.trim()) return "";
  if (t.includes("lembongan")) return "lembongan";
  if (t.includes("pontoon") || t.includes("poonton")) return "pontoon";
  if (t.includes("exotic")) {
    // "Exotic 2 Places" = Kelingking + Crystal Bay; the 3/4 places package also visits Broken Beach and Angel Billabong.
    return /exotic\s*2/.test(t) ? "exotic_crystal" : "exotic";
  }
  if (t.includes("combination") || t.includes("combo") || (t.includes("east") && t.includes("west"))) {
    return t.includes("kelingking") ? "combination_kelingking" : "combination4";
  }
  if (t.includes("east")) return /tell?e?tub|teletub|telletub/.test(t) ? "east_telletubies" : "east";
  if (t.includes("west")) return t.includes("snorkel") ? "exotic" : "west";
  if (t.includes("snorkel")) return "snorkeling";
  return "";
}

export const ratingLabel = (v) => RATINGS.find((r) => r.value === v)?.label || "";
