"use client"
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { supabase, supabaseConfigured } from "./lib/supabase";
import {
  Plus,
  Minus,
  RotateCcw,
  ChevronDown,
  Search,
  X,
  Trash2,
  Waves,
  Users,
  Pencil,
  Sparkles,
  Calendar,
  Copy,
  Check,
  List,
  FolderPlus,
  Layers,
  LayoutDashboard,
  Calculator,
  Database,
  TrendingUp,
  DollarSign,
  CheckCircle2,
  FileSpreadsheet,
  CalendarDays,
  Save,
  LogOut,
  ShieldAlert,
  User,
  AlertCircle,
  CheckCircle,
  UserPlus,
  Key,
  Lock,
  Settings2,
  Bot,
  FileText,
  Clock,
  MessageSquare,
  Send,
  RefreshCw,
  SlidersHorizontal,
  Tag,
  Folder,
  Eye,
  Sun,
  Moon,
  Cloud,
  CloudLightning,
  Activity,
  Globe,
  Wifi,
  Package,
} from "lucide-react";

const COLORS = {
  ocean: "#082624",
  oceanLight: "#0F3D3A",
  deep: "#0B2E2C",
  cardSub: "#165450",
  sand: "#F4EEDD",
  sandDeep: "#EFECE6",
  coral: "#E05A47",
  coralSoft: "#F28C7D",
  ink: "#132422",
  muted: "#3B5B56",
  line: "#1C6B66",
  profit: "#1B5E20",
  confirmedText: "#1B5E20",
};

const DEFAULT_CATALOG = [
  {
    id: "dive",
    title: "Snorkeling & Diving",
    items: [
      ["Wonderland 4 Place", 900000],
      ["Elite 4 Place", 900000],
      ["Ocean 4 Place", 1200000],
      ["Gili Snorkeling", 150000],
      ["Wonderland 3 Place", 800000],
      ["Elite 3 Place", 850000],
      ["Ocean 3 Place", 900000],
      ["Wonderland 2 Place", 750000],
      ["Elite 2 Place", 800000],
      ["Ocean 2 Place", 850000],
      ["Sharing Snorkeling", 150000],
      ["No Snorkeling", 0],
      ["Manta Point Private", 2500000],
      ["Manta Point Sharing", 300000],
      ["Maruti 3 Place Sharing", 100000],
      ["Turtle Conservation", 100000],
      ["2 Dives Certified", 1500000],
      ["3 Dives Certified", 2000000],
      ["4 Dives (1 Day)", 2500000],
      ["6 Dives (2 Days)", 3800000],
      ["12 Dives (4 Days)", 7200000],
      ["Scuba Refresher", 200000],
      ["Try Scuba 2 Dive", 1700000],
      ["Try Scuba 3 Dives", 2200000],
      ["Pool Session", 500000],
    ],
  },
  {
    id: "resto",
    title: "Resto / Meals",
    items: [
      ["Arjuna Lunch 100", 100000],
      ["D'MM Lunch 50", 50000],
      ["Arjuna Lunch 75", 75000],
      ["Funtasea 50", 50000],
      ["Maruti Lunch 100", 100000],
      ["Maruti Lunch 75", 75000],
      ["Maruti Lunch Buffet", 150000],
      ["TA Resto 50", 50000],
      ["TA Resto Buffet", 100000],
      ["Guide Lunch", 50000],
      ["The Aura Resto 50", 50000],
      ["The Aura Resto 100", 100000],
      ["Angel Bilabong 125", 125000],
      ["Dhaba 50", 50000],
      ["Dhaba 75", 75000],
      ["Dhaba 100", 100000],
      ["Dhaba 120", 120000],
      ["Sorent 50", 50000],
      ["Sorent 100", 100000],
      ["Khamara 150", 150000],
      ["Amok 125", 125000],
      ["Amok 150", 150000],
      ["Amerta 300", 300000],
      ["Dinner 150", 150000],
      ["Dinner 250", 250000],
      ["Lunch 200", 200000],
      ["No Lunch", 0],
    ],
  },
  {
    id: "inclusion",
    title: "Inclusions & Extras",
    items: [
      ["Snack Box + Mineral", 10000],
      ["Retribution Fee", 25000],
      ["Diamond & Atuh Entry", 60000],
      ["Tree House Entry", 30000],
      ["Paluang Cliff Entry", 35000],
      ["Kelapa Glass", 10000],
      ["Kelapa Whole", 20000],
      ["Welcome Drink Arjuna 5", 5000],
      ["Welcome Drink Arjuna 10", 10000],
      ["Welcome Drink Maruti", 20000],
      ["Guide Fee Day", 500000],
      ["Guide Gili Fee", 500000],
      ["Beer Local", 50000],
      ["Pontoon Pass", 50000],
      ["Push Bike Rental", 50000],
      ["Sunset Drink Gili", 50000],
    ],
  },
  {
    id: "hotel",
    title: "Accommodation & Hotels",
    items: [
      ["Accommodation Semabu Resort", 1800000],
      ["Accommodation AWK Resort", 1500000],
      ["Accommodation MAUA Villa", 2900000],
      ["Accommodation Gili Hotel", 700000],
    ],
  },
  {
    id: "car",
    title: "Car Transport Vendor",
    items: [
      ["West Car Transport", 450000],
      ["East Car Transport", 450000],
      ["Combination West-East Car", 550000],
      ["Extra Car 500", 500000],
      ["Extra Car 350", 350000],
      ["Extra Car 250", 250000],
      ["Extra Car 150", 150000],
      ["Extra Car 50", 50000],
      ["Luggage Van", 200000],
      ["No Car Transport", 0],
    ],
  },
  {
    id: "transport",
    title: "Transport Bali (Drop-off)",
    items: [
      ["Kuta Transfer", 300000],
      ["Seminyak Transfer", 300000],
      ["Denpasar Transfer", 300000],
      ["Nusa Dua Transfer", 350000],
      ["Jimbaran Transfer", 350000],
      ["Uluwatu Transfer", 400000],
      ["Ubud Transfer", 400000],
      ["Canggu Transfer", 400000],
      ["No Bali Transfer", 0],
    ],
  },
  {
    id: "boat",
    title: "Fast Boat Vendor",
    items: [
      ["Maruti Return Ticket", 250000],
      ["Maruti One Way Ticket", 110000],
      ["Rayfish Return Ticket", 200000],
      ["Rayfish One Way Ticket", 120000],
      ["Einstein Return Ticket", 300000],
      ["Einstein One Way Ticket", 150000],
      ["Axestone Return Ticket", 200000],
      ["Axestone One Way Ticket", 100000],
      ["Eka Jaya Gili Fast Boat", 500000],
      ["Sanjaya Return Ticket", 180000],
      ["Sanjaya One Way Ticket", 75000],
      ["Arjuna Return Ticket", 150000],
      ["Arjuna One Way Ticket", 75000],
      ["Gangga Return Ticket", 200000],
      ["Glory Return Ticket", 200000],
      ["Boat Guide Ticket", 100000],
    ],
  },
].map((cat) => ({
  ...cat,
  items: cat.items.map(([name, price], i) => ({
    id: `${cat.id}-${i}`,
    name,
    price,
    mode: undefined,
    capacity: undefined,
    threshold: undefined,
    surcharge: undefined,
  })),
}));

const DEFAULT_PRESETS = [
  {
    id: "west-pkg",
    label: "West Nusa Penida Tour",
    picks: [
      ["car", "West Car Transport"],
      ["boat", "Maruti Return Ticket"],
      ["resto", "Arjuna Lunch 100"],
      ["inclusion", "Retribution Fee"],
      ["inclusion", "Snack Box + Mineral"],
    ],
  },
  {
    id: "east-pkg",
    label: "East Nusa Penida Tour",
    picks: [
      ["car", "East Car Transport"],
      ["boat", "Maruti Return Ticket"],
      ["resto", "Arjuna Lunch 100"],
      ["inclusion", "Diamond & Atuh Entry"],
      ["inclusion", "Retribution Fee"],
      ["inclusion", "Snack Box + Mineral"],
    ],
  },
  {
    id: "combo-pkg",
    label: "West + East Combination",
    picks: [
      ["car", "Combination West-East Car"],
      ["boat", "Maruti Return Ticket"],
      ["resto", "Arjuna Lunch 100"],
      ["inclusion", "Retribution Fee"],
      ["inclusion", "Diamond & Atuh Entry"],
      ["inclusion", "Snack Box + Mineral"],
    ],
  },
];


const AI_PERSONAS = [
  {
    id: "advisor",
    title: "Warm Travel Advisor (Recommended)",
    description: "Friendly, structured, high-converting WhatsApp proposal highlighting seamless private logistics.",
  },
  {
    id: "vip",
    title: "VIP Luxury Concierge",
    description: "Exclusive white-glove tone emphasizing privacy, unhurried timing, and premium experiences.",
  },
  {
    id: "closer",
    title: "Short & Punchy WhatsApp Closer",
    description: "Direct bulleted format optimized for quick client phone viewing and fast deposit closing.",
  },
  {
    id: "guide",
    title: "Friendly Island Local Guide",
    description: "Authentic local hospitality sharing insider photo spot tips and warm advice.",
  },
  {
    id: "bilingual",
    title: "Bilingual Specialist (English + Indonesian)",
    description: "Clear dual-language proposal ideal for international & domestic group bookings.",
  },
];

const AI_LANGUAGES = [
  "English",
  "Bahasa Indonesia",
  "Bilingual (English + Indonesian)",
  "Mandarin Chinese",
  "French",
  "German",
  "Japanese",
  "Russian",
];

const idr = (n) => "Rp" + Math.round(n || 0).toLocaleString("id-ID");

function getAutoRuleForItem(catId, itemName = "", item = null) {
  if (item && item.mode) {
    return {
      mode: item.mode,
      capacity: item.capacity ?? 4,
      threshold: item.threshold ?? 2,
      surcharge: item.surcharge ?? 50000,
    };
  }
  const lower = itemName.toLowerCase();
  if (lower.includes("guide")) {
    return { mode: "flat", capacity: 1, threshold: 0, surcharge: 0 };
  }
  if (catId === "boat" || catId === "resto" || catId === "inclusion") {
    return { mode: "pax", capacity: 1, threshold: 0, surcharge: 0 };
  }
  if (catId === "hotel") {
    return { mode: "unit", capacity: 2, threshold: 0, surcharge: 0 };
  }
  if (catId === "car") {
    return { mode: "unit", capacity: 4, threshold: 0, surcharge: 0 };
  }
  if (catId === "dive") {
    if (lower.includes("sharing") || lower.includes("certified") || lower.includes("dive")) {
      return { mode: "pax", capacity: 1, threshold: 0, surcharge: 0 };
    }
    // Private snorkeling "N Place": group price covers up to 4 pax, +50,000 per extra pax.
    if (/\d\s*place/.test(lower)) {
      return { mode: "tier", capacity: 4, threshold: 4, surcharge: 50000 };
    }
    return { mode: "unit", capacity: 4, threshold: 0, surcharge: 0 };
  }
  return { mode: "flat", capacity: 4, threshold: 2, surcharge: 50000 };
}

function computeItemCost(item, cfg, totalPax, weightedPax) {
  if (cfg.override !== "" && cfg.override != null && !isNaN(parseFloat(cfg.override))) {
    return parseFloat(cfg.override);
  }
  const effectiveMode = item.mode || cfg.mode || "pax";
  const effectiveCapacity = item.capacity ?? cfg.capacity ?? 4;
  const effectiveThreshold = item.threshold ?? cfg.threshold ?? 2;
  const effectiveSurcharge = item.surcharge ?? cfg.surcharge ?? 50000;

  if (effectiveMode === "flat") return (cfg.qty || 0) * item.price;
  if (effectiveMode === "pax") return weightedPax * item.price;
  if (effectiveMode === "unit") return Math.ceil(totalPax / Math.max(1, effectiveCapacity)) * item.price;
  if (effectiveMode === "tier") {
    return item.price + Math.max(0, totalPax - effectiveThreshold) * effectiveSurcharge;
  }
  return 0;
}

function isSelected(cfg) {
  if (cfg.mode === "flat") return (cfg.qty || 0) > 0;
  return !!cfg.included;
}

function ruleCaption(item, cfg, totalPax) {
  const effectiveMode = item.mode || cfg.mode || "pax";
  const effectiveCapacity = item.capacity ?? cfg.capacity ?? 4;
  const effectiveThreshold = item.threshold ?? cfg.threshold ?? 2;
  const effectiveSurcharge = item.surcharge ?? cfg.surcharge ?? 50000;

  if (effectiveMode === "pax") return `${idr(item.price)} / pax`;
  if (effectiveMode === "unit") {
    const units = Math.ceil(totalPax / Math.max(1, effectiveCapacity));
    return `${idr(item.price)} / unit · ${effectiveCapacity} pax / unit · ${units} unit${units > 1 ? "s" : ""}`;
  }
  if (effectiveMode === "tier") {
    const extra = Math.max(0, totalPax - effectiveThreshold);
    return `${idr(item.price)} base (${effectiveThreshold} pax max) + ${extra} × ${idr(effectiveSurcharge)}`;
  }
  return idr(item.price);
}

const copyToClipboard = async (text) => {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    console.warn("Clipboard API blocked or unavailable, using fallback...", err);
  }

  try {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    textArea.style.top = "-999999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand("copy");
    document.body.removeChild(textArea);
    return successful;
  } catch (fallbackErr) {
    console.error("Fallback copy failed:", fallbackErr);
    return false;
  }
};

const profileToUser = (p) => ({
  id: p.id,
  username: p.username,
  email: p.email,
  name: p.name,
  role: p.role,
  status: p.status,
  minMargin: Number(p.min_margin),
  canSeeVendorCosts: p.can_see_vendor_costs,
  canEditCatalog: p.can_edit_catalog,
  canOverrideCosts: p.can_override_costs,
  canEditPresets: p.can_edit_presets,
  canAdjustMargin: !!p.can_adjust_margin,
  canSeeAllDashboardQuotes: p.can_see_all_dashboard_quotes,
  canAccessDashboard: p.can_access_dashboard,
  createdAt: (p.created_at || "").slice(0, 10),
});


const DEFAULT_QUOTE_TEMPLATES = {
  quote_en: `QUOTATION - {{title}}
Date: {{today}}
{{details}}

TOUR SUMMARY
{{title}} for {{pax_text}} ({{days}} day(s)) at {{price_pax}} per person ({{price_total}} in total).

ITINERARY
{{itinerary}}
{{notes}}
INCLUSIONS
{{inclusions}}

PRICE
{{price_lines}}

EXCLUSIONS
- Personal expenses, tips and travel insurance
- Anything not listed under Inclusions

Thank you for choosing us.`,
  quote_id: `PENAWARAN HARGA - {{title}}
Tanggal: {{today}}
{{details}}

RINGKASAN TOUR
{{title}} untuk {{pax_text}} ({{days}} hari), harga {{price_pax}} per orang (total {{price_total}}).

ITINERARY
{{itinerary}}
{{notes}}
YANG TERMASUK
{{inclusions}}

HARGA
{{price_lines}}

TIDAK TERMASUK
- Pengeluaran pribadi, tip dan asuransi perjalanan
- Hal lain yang tidak tercantum pada bagian "Yang termasuk"

Terima kasih telah memilih kami.`,
  wa_en: `{{greeting}}, here is our quotation 🌴

*{{title}}* ({{days}} day(s))
{{details_wa}}
👥 {{pax_text}}

*Itinerary*
{{itinerary_wa}}
{{notes}}
*Included*
{{inclusions_wa}}

💰 *Price: {{price_pax}} / pax*
Total: {{price_total}}
{{child_line}}
Please let us know if you would like to proceed or change anything. Thank you! 🙏`,
  wa_id: `{{greeting}}, berikut penawaran dari kami 🌴

*{{title}}* ({{days}} hari)
{{details_wa}}
👥 {{pax_text}}

*Itinerary*
{{itinerary_wa}}
{{notes}}
*Sudah termasuk*
{{inclusions_wa}}

💰 *Harga: {{price_pax}} / pax*
Total: {{price_total}}
{{child_line}}
Kabari kami kalau mau lanjut atau ada yang ingin diubah. Terima kasih! 🙏`,
  // "WhatsApp Text" button: short quotation with core inclusions only (no vendor cost prices).
  wq: `📍 *TOUR QUOTATION - {{title}} ({{days_label}})*
{{quote_info}}
-----------------------------------

{{itinerary_incl}}

-----------------------------------
🏷 *Total Sell Price: {{price_total}}*
👤 Adult Price / pax: {{price_pax}}
{{child_line}}

Thank you for choosing our tour services! ✨`,
};

const WQ_PLACEHOLDERS = [
  "{{title}}", "{{days_label}}", "{{quote_info}}", "{{itinerary_incl}}",
  "{{price_total}}", "{{price_pax}}", "{{child_line}}",
];

const TEMPLATE_PLACEHOLDERS = [
  "{{title}}", "{{today}}", "{{details}}", "{{details_wa}}", "{{greeting}}", "{{pax_text}}", "{{days}}",
  "{{itinerary}}", "{{itinerary_wa}}", "{{notes}}", "{{inclusions}}", "{{inclusions_wa}}",
  "{{price_pax}}", "{{price_total}}", "{{price_lines}}", "{{child_line}}",
];

function fillTemplate(template, vars) {
  return String(template || "")
    .replace(/\{\{(\w+)\}\}/g, (m, key) => (key in vars ? vars[key] : m))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Customer-facing label for a selected item in WhatsApp text: keeps only the core
// inclusion (e.g. "Lunch") and drops restaurant/vendor names and price codes.
// Returns null for free/"No ..." items so they are left out.
function coreInclusionLabel({ item, cat }) {
  const name = (item.name || "").trim();
  if (!item.price || /^no\s/i.test(name)) return null;
  switch (cat?.id) {
    case "resto":
      if (/guide/i.test(name)) return name;
      return /dinner/i.test(name) ? "Dinner" : "Lunch";
    case "car":
      if (/luggage/i.test(name)) return name;
      return /extra/i.test(name) ? "Extra car" : "Private car transport";
    case "boat":
      if (/guide/i.test(name)) return name;
      if (/one\s*way/i.test(name)) return "Fast boat ticket (one way)";
      if (/return/i.test(name)) return "Fast boat ticket (return)";
      return "Fast boat ticket";
    case "dive": {
      const m = name.match(/^(?:wonderland|elite|ocean)\s+(\d)\s+place/i);
      return m ? `Snorkeling (${m[1]} spots)` : name;
    }
    case "inclusion":
      return name.replace(/\s+(?:arjuna|maruti)\b/i, "").replace(/\s+\d+$/, "").trim() || name;
    default:
      return name;
  }
}

function coreInclusionLabels(selectedItems) {
  const labels = [];
  selectedItems.forEach((it) => {
    const label = coreInclusionLabel(it);
    if (label && !labels.includes(label)) labels.push(label);
  });
  return labels;
}

const DEFAULT_AI_PROMPT =
  "You are an expert, warm, and high-converting Bali & Nusa Penida tour coordinator. Create a clear, engaging tour proposal for WhatsApp.";

export default function App() {
  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem("system_theme_preference");
      if (saved) return saved;
      return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    } catch (e) {
      return "light";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("system_theme_preference", themeMode);
    } catch (e) {
      console.error(e);
    }
  }, [themeMode]);

  const isDark = themeMode === "dark";

  const THEME = useMemo(() => {
    if (isDark) {
      return {
        bg: "#082624",
        cardBg: "#0F3D3A",
        cardDeepBg: "#0B2E2C",
        cardSub: "#165450",
        textMain: "#F4EEDD",
        textMuted: "#92C1BA",
        border: "#1C6B66",
        inputBg: "#0B2E2C",
        inputText: "#F4EEDD",
      };
    }
    return {
      bg: "#F2EFE9",
      cardBg: "#FFFFFF",
      cardDeepBg: "#EFECE6",
      cardSub: "#0E4A47",
      textMain: "#132422",
      textMuted: "#3B5B56",
      border: "#C8BEA7",
      inputBg: "#FFFFFF",
      inputText: "#132422",
    };
  }, [isDark]);

  const [activityLogs, setActivityLogs] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(!supabaseConfigured);
  const [authBusy, setAuthBusy] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const lastSynced = useRef({ catalog: null, presets: null, ai_prompt: null });

  const [impersonatedUserId, setImpersonatedUserId] = useState(null);
  const [currentPage, setCurrentPage] = useState("simulator");

  const effectiveUser = useMemo(() => {
    if (!currentUser) return null;
    if (currentUser.role === "GOD" && impersonatedUserId) {
      const found = usersList.find((u) => u.id === impersonatedUserId);
      if (found) return found;
    }
    return currentUser;
  }, [currentUser, impersonatedUserId, usersList]);

  const isRealGodUser = currentUser?.role === "GOD";
  const isGodUser = effectiveUser?.role === "GOD";
  const isFreelanceSales = effectiveUser?.role === "Freelance Sales" || effectiveUser?.role === "Partner Agency / B2B Reseller";
  const userMinMargin = effectiveUser?.minMargin ?? 0;

  const canSeeCosts = isGodUser || (effectiveUser?.canSeeVendorCosts !== false && !isFreelanceSales);
  const canEditCat = isGodUser || (!isFreelanceSales && !!effectiveUser?.canEditCatalog);
  const canEditPresets = isGodUser || (!isFreelanceSales && !!effectiveUser?.canEditPresets);
  const canOverrideCost = canSeeCosts && (isGodUser || !!effectiveUser?.canOverrideCosts);
  const canAdjustMargin = isGodUser || (!isFreelanceSales && !!effectiveUser?.canAdjustMargin);
  const canSeeAllQuotes = isGodUser || (!isFreelanceSales && !!effectiveUser?.canSeeAllDashboardQuotes);
  const canAccessDashboard = isGodUser || effectiveUser?.canAccessDashboard !== false;

  const [authForm, setAuthForm] = useState({
    username: "",
    password: "",
  });
  const [authNotice, setAuthNotice] = useState({ type: "", text: "" });

  const [newUserForm, setNewUserForm] = useState({
    username: "",
    password: "",
    name: "",
    email: "",
    role: "Staff Agent",
    minMargin: 20,
    canSeeVendorCosts: true,
    canEditCatalog: false,
    canOverrideCosts: false,
    canEditPresets: false,
    canAdjustMargin: false,
    canSeeAllDashboardQuotes: false,
    canAccessDashboard: true,
  });
  const [userNotice, setUserNotice] = useState({ type: "", text: "" });
  const [editingUser, setEditingUser] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [editBusy, setEditBusy] = useState(false);

  const [catalog, setCatalog] = useState(DEFAULT_CATALOG);
  const [presets, setPresets] = useState(DEFAULT_PRESETS);
  const [savedHistory, setSavedHistory] = useState([]);

  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [showWhatsappModal, setShowWhatsappModal] = useState(false);
  const [showQuoteTemplateModal, setShowQuoteTemplateModal] = useState(false);
  const [quoteTemplates, setQuoteTemplates] = useState(DEFAULT_QUOTE_TEMPLATES);
  const [templateTab, setTemplateTab] = useState("quote");
  const [templateLang, setTemplateLang] = useState("en");
  const [templateNotes, setTemplateNotes] = useState("");
  const [templateOutput, setTemplateOutput] = useState("");
  const [templateEditing, setTemplateEditing] = useState(false);
  const [templateDraft, setTemplateDraft] = useState("");
  const [waqOutput, setWaqOutput] = useState("");
  const [waqEditing, setWaqEditing] = useState(false);
  const [waqDraft, setWaqDraft] = useState("");
  const [aiPersona, setAiPersona] = useState("advisor");
  const [aiLanguage, setAiLanguage] = useState("English");
  const [masterAiPrompt, setMasterAiPrompt] = useState(DEFAULT_AI_PROMPT);
  const [generatedAiProposal, setGeneratedAiProposal] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const logUserActivity = useCallback((actionDescription, quoteId = null) => {
    if (!currentUser || !supabase) return;
    const logEntry = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      userName: currentUser.name,
      username: currentUser.username,
      role: currentUser.role,
      action: actionDescription,
      quoteId: quoteId || "",
    };
    setActivityLogs((prev) => [logEntry, ...prev].slice(0, 50));
    supabase
      .from("activity_logs")
      .insert({ data: logEntry })
      .then(({ error }) => {
        if (error) console.error("Activity log failed:", error.message);
      });
  }, [currentUser]);

  const fetchProfile = useCallback(async (userId) => {
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error || !data || data.status !== "Approved") return null;
    return profileToUser(data);
  }, []);

  // Loads everything shared between team members from the cloud database.
  const loadSharedData = useCallback(async (user) => {
    if (!supabase || !user) return;
    const isGod = user.role === "GOD";
    const [stateRes, quotesRes, usersRes, logsRes] = await Promise.all([
      supabase.from("app_state").select("key,value"),
      supabase.from("quotes").select("data").order("updated_at", { ascending: false }).limit(500),
      isGod ? supabase.from("profiles").select("*").order("created_at") : Promise.resolve({ data: null }),
      isGod
        ? supabase.from("activity_logs").select("data").order("created_at", { ascending: false }).limit(50)
        : Promise.resolve({ data: null }),
    ]);

    const remote = {};
    (stateRes.data || []).forEach((row) => {
      remote[row.key] = row.value;
    });
    const nextCatalog = remote.catalog ?? DEFAULT_CATALOG;
    const nextPresets = remote.presets ?? DEFAULT_PRESETS;
    const nextPrompt = remote.ai_prompt ?? DEFAULT_AI_PROMPT;
    const nextTemplates = { ...DEFAULT_QUOTE_TEMPLATES, ...(remote.quote_templates || {}) };
    lastSynced.current = {
      catalog: JSON.stringify(nextCatalog),
      presets: JSON.stringify(nextPresets),
      ai_prompt: JSON.stringify(nextPrompt),
      quote_templates: JSON.stringify(nextTemplates),
    };
    setQuoteTemplates(nextTemplates);
    setCatalog(nextCatalog);
    setPresets(nextPresets);
    setMasterAiPrompt(nextPrompt);

    if (!quotesRes.error) setSavedHistory((quotesRes.data || []).map((r) => r.data));
    setUsersList(usersRes.data ? usersRes.data.map(profileToUser) : [user]);
    if (logsRes.data) setActivityLogs(logsRes.data.map((r) => r.data));
    setDataLoaded(true);
  }, []);

  // Restore an existing sign-in when the page opens.
  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data?.session) {
        const user = await fetchProfile(data.session.user.id);
        if (!active) return;
        if (user) {
          setCurrentUser(user);
          await loadSharedData(user);
        } else {
          await supabase.auth.signOut();
        }
      }
      if (active) setAuthReady(true);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setCurrentUser(null);
        setDataLoaded(false);
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [fetchProfile, loadSharedData]);

  // Keep every team member's screen up to date.
  useEffect(() => {
    if (!currentUser || !dataLoaded) return undefined;
    const refresh = () => {
      if (document.visibilityState === "visible") loadSharedData(currentUser);
    };
    const timer = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [currentUser, dataLoaded, loadSharedData]);

  const syncSharedState = useCallback(
    async (key, value) => {
      if (!supabase || !currentUser) return;
      const json = JSON.stringify(value);
      if (lastSynced.current[key] === json) return;
      lastSynced.current[key] = json;
      const { error } = await supabase
        .from("app_state")
        .upsert({ key, value, updated_by: currentUser.id, updated_at: new Date().toISOString() });
      if (error) {
        console.error(`Could not save ${key}:`, error.message);
        lastSynced.current[key] = null;
      }
    },
    [currentUser]
  );

  const isRealGod = currentUser?.role === "GOD";

  useEffect(() => {
    if (dataLoaded && (isRealGod || currentUser?.canEditCatalog)) syncSharedState("catalog", catalog);
  }, [catalog, dataLoaded, isRealGod, currentUser, syncSharedState]);

  useEffect(() => {
    if (dataLoaded && (isRealGod || currentUser?.canEditPresets)) syncSharedState("presets", presets);
  }, [presets, dataLoaded, isRealGod, currentUser, syncSharedState]);

  useEffect(() => {
    if (dataLoaded && (isRealGod || currentUser?.canEditPresets)) syncSharedState("quote_templates", quoteTemplates);
  }, [quoteTemplates, dataLoaded, isRealGod, currentUser, syncSharedState]);

  useEffect(() => {
    if (dataLoaded && isRealGod) syncSharedState("ai_prompt", masterAiPrompt);
  }, [masterAiPrompt, dataLoaded, isRealGod, syncSharedState]);

  const persistQuote = useCallback(async (record) => {
    if (!supabase) return;
    const { error } = await supabase
      .from("quotes")
      .upsert({ id: record.id, data: record, updated_at: new Date().toISOString() });
    if (error) console.error("Could not save quote:", error.message);
  }, []);

  const createDefaultQuoteSession = (titleOverride = null) => {
    const minM = currentUser?.minMargin ?? 25;
    const seriesNumber = Math.floor(1000 + Math.random() * 9000);
    const generatedId = `QUOTE-${seriesNumber}-${Date.now().toString().slice(-4)}`;
    return {
      id: generatedId,
      title: titleOverride || generatedId,
      status: "Draft",
      pic: currentUser?.name || "Wayman Lead",
      agent: currentUser?.role || "Staff Agent",
      savedBy: currentUser?.username || "system",
      activityDate: new Date().toISOString().split("T")[0],
      confirmedAt: null,
      adults: 2,
      kids: 0,
      kidsRate: 65,
      margin: Math.max(25, minM),
      days: [
        {
          id: `day-${Date.now()}-1`,
          title: "Day 1 - Nusa Penida West",
          presetName: "",
          itemConfig: {},
          custom: [],
        },
      ],
      activeDayIndex: 0,
    };
  };

  const [quotes, setQuotes] = useState([createDefaultQuoteSession()]);
  const [activeQuoteIndex, setActiveQuoteIndex] = useState(0);

  const [open, setOpen] = useState({ dive: true, car: true, boat: true, resto: true, inclusion: true });
  const [query, setQuery] = useState("");
  const [loadNotice, setLoadNotice] = useState({ type: "", text: "" });
  const [copied, setCopied] = useState(false);

  const [editingCatalogItem, setEditingCatalogItem] = useState(null);
  const [newCatTitle, setNewCatTitle] = useState("");
  const [newItemForms, setNewItemForms] = useState({});

  const [customItemForm, setCustomItemForm] = useState({ name: "", price: "", mode: "flat" });

  const [editingPreset, setEditingPreset] = useState(null);
  const [presetQuery, setPresetQuery] = useState("");
  const [newPresetForm, setNewPresetForm] = useState({ label: "", picks: [] });

  const currentQuote = quotes[activeQuoteIndex] || quotes[0];

  const updateCurrentQuote = (patch) => {
    setQuotes((prev) =>
      prev.map((q, i) => (i === activeQuoteIndex ? { ...q, ...patch } : q))
    );
  };

  const handleAddNewWorkspaceTab = () => {
    const newSession = createDefaultQuoteSession();
    setQuotes((prev) => [...prev, newSession]);
    setActiveQuoteIndex(quotes.length);
    logUserActivity(`Opened new workspace tab ${newSession.id}`, newSession.id);
  };

  const handleCloseWorkspaceTab = (tabIdx) => {
    if (quotes.length <= 1) return;
    setQuotes((prev) => prev.filter((_, i) => i !== tabIdx));
    if (activeQuoteIndex >= quotes.length - 1) {
      setActiveQuoteIndex(Math.max(0, quotes.length - 2));
    }
  };

  const adults = currentQuote?.adults || 2;
  const setAdults = (val) => {
    const nextVal = typeof val === "function" ? val(currentQuote.adults) : val;
    updateCurrentQuote({ adults: nextVal });
    logUserActivity(`Changed adults count to ${nextVal}`, currentQuote?.id);
  };

  const kids = currentQuote?.kids || 0;
  const setKids = (val) => {
    const nextVal = typeof val === "function" ? val(currentQuote.kids) : val;
    updateCurrentQuote({ kids: nextVal });
    logUserActivity(`Changed kids count to ${nextVal}`, currentQuote?.id);
  };

  // FOC / TL: guests who travel free (e.g. group leader). They cost money but pay nothing, so
  // their cost is spread over the paying guests.
  const foc = currentQuote?.foc || 0;
  const setFoc = (val) => {
    const nextVal = Math.max(0, typeof val === "function" ? val(currentQuote.foc || 0) : val);
    updateCurrentQuote({ foc: nextVal });
    logUserActivity(`Changed FOC/TL count to ${nextVal}`, currentQuote?.id);
  };

  const kidsRate = currentQuote?.kidsRate || 65;
  const setKidsRate = (val) => {
    const nextVal = typeof val === "function" ? val(currentQuote.kidsRate) : val;
    updateCurrentQuote({ kidsRate: nextVal });
  };

  const manualAdultPrice = currentQuote?.manualAdultPrice ?? null;
  const setManualAdultPrice = (val) =>
    updateCurrentQuote({ manualAdultPrice: val === "" || val === null || Number(val) <= 0 ? null : Number(val) });

  const margin = currentQuote?.margin || 25;
  const setMargin = (val) => {
    if (!canAdjustMargin) return;
    const requested = typeof val === "function" ? val(currentQuote.margin) : val;
    const finalMargin = isGodUser ? requested : Math.max(requested, userMinMargin);
    updateCurrentQuote({ margin: finalMargin });
  };

  const days = currentQuote?.days || [];
  const setDays = (val) =>
    updateCurrentQuote({
      days: typeof val === "function" ? val(currentQuote.days) : val,
    });

  const activeDayIndex = currentQuote?.activeDayIndex || 0;
  const setActiveDayIndex = (idx) => updateCurrentQuote({ activeDayIndex: idx });

  const activeDay = days[activeDayIndex] || days[0];

  const totalPax = adults + kids + foc; // everyone who travels (vehicles, tiers)
  const weightedPax = adults + kids * (kidsRate / 100); // paying guests: the price is divided by this
  const costPax = weightedPax + foc; // per-pax vendor cost: FOC/TL cost the full adult rate

  const handleAddDay = () => {
    const nextDayNum = days.length + 1;
    const newDay = {
      id: `day-${Date.now()}-${nextDayNum}`,
      title: `Day ${nextDayNum} - Itinerary`,
      presetName: "",
      itemConfig: {},
      custom: [],
    };
    setDays((prev) => [...prev, newDay]);
    setActiveDayIndex(days.length);
    logUserActivity(`Added Day ${nextDayNum} to itinerary`, currentQuote?.id);
  };

  const handleRemoveDay = (dayIdx) => {
    if (days.length <= 1) return;
    setDays((prev) => prev.filter((_, idx) => idx !== dayIdx));
    if (activeDayIndex >= days.length - 1) {
      setActiveDayIndex(Math.max(0, days.length - 2));
    }
    logUserActivity(`Removed Day ${dayIdx + 1} from itinerary`, currentQuote?.id);
  };

  const handleUpdateDayTitle = (newTitle) => {
    setDays((prev) =>
      prev.map((d, i) => (i === activeDayIndex ? { ...d, title: newTitle } : d))
    );
  };

  const handleAddCustomItem = (e) => {
    e.preventDefault();
    if (!customItemForm.name.trim() || !customItemForm.price) return;

    const newCustom = {
      id: `custom-${Date.now()}`,
      name: customItemForm.name.trim(),
      price: Number(customItemForm.price) || 0,
      mode: customItemForm.mode || "flat",
      qty: 1,
    };

    setDays((prev) =>
      prev.map((d, i) =>
        i === activeDayIndex ? { ...d, custom: [...(d.custom || []), newCustom] } : d
      )
    );

    setCustomItemForm({ name: "", price: "", mode: "flat" });
    logUserActivity(`Added custom item "${newCustom.name}" to Day ${activeDayIndex + 1}`, currentQuote?.id);
  };

  const handleRemoveCustomItem = (customId) => {
    setDays((prev) =>
      prev.map((d, i) =>
        i === activeDayIndex ? { ...d, custom: (d.custom || []).filter((c) => c.id !== customId) } : d
      )
    );
  };

  // Sets a manual price (replaces the calculated cost) for one line of a specific day.
  const setDayItemOverride = (dayId, itemId, catId, itemName, value) => {
    setDays((prev) =>
      prev.map((d) => {
        if (d.id !== dayId) return d;
        const currentCfg = d.itemConfig[itemId] || defaultConfigFor(catId, itemName);
        return { ...d, itemConfig: { ...d.itemConfig, [itemId]: { ...currentCfg, override: value } } };
      })
    );
  };

  const handleRemoveItemFromDay = (dayId, itemId, catId, itemName, cfgMode) => {
    if (catId === "custom") {
      setDays((prev) =>
        prev.map((d) => (d.id === dayId ? { ...d, custom: (d.custom || []).filter((c) => c.id !== itemId) } : d))
      );
    } else {
      setDays((prev) =>
        prev.map((d) => {
          if (d.id !== dayId) return d;
          const currentCfg = d.itemConfig[itemId];
          if (!currentCfg) return d;
          if (currentCfg.mode === "flat" || cfgMode === "flat") {
            return {
              ...d,
              itemConfig: { ...d.itemConfig, [itemId]: { ...currentCfg, qty: 0 } },
            };
          }
          return {
            ...d,
            itemConfig: { ...d.itemConfig, [itemId]: { ...currentCfg, included: false, override: "" } },
          };
        })
      );
    }
    logUserActivity(`Removed item "${itemName}" from tour itinerary`, currentQuote?.id);
  };

  const adminRequest = async (method, body) => {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    const res = await fetch("/api/admin/users", {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || "Request failed.");
    return payload;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthNotice({ type: "", text: "" });
    if (!supabase) {
      setAuthNotice({ type: "error", text: "The app is not connected to its database yet." });
      return;
    }
    const identifier = authForm.username.trim().toLowerCase();
    const email = identifier.includes("@") ? identifier : `${identifier}@tourhq.com`;

    setAuthBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: authForm.password });
      if (error || !data?.user) {
        setAuthNotice({ type: "error", text: "Invalid username or password." });
        return;
      }
      const user = await fetchProfile(data.user.id);
      if (!user) {
        await supabase.auth.signOut();
        setAuthNotice({ type: "error", text: "This account is not active. Please contact your administrator." });
        return;
      }
      setCurrentUser(user);
      await loadSharedData(user);
      setAuthForm({ username: "", password: "" });
      setCurrentPage("simulator");
      supabase.from("activity_logs").insert({
        data: {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          userName: user.name,
          username: user.username,
          role: user.role,
          action: `Logged in as ${user.username} (${user.role})`,
          quoteId: "",
        },
      }).then(() => {});
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGodCreateUser = async (e) => {
    e.preventDefault();
    setUserNotice({ type: "", text: "" });

    if (!newUserForm.username.trim() || !newUserForm.name.trim() || !newUserForm.password.trim()) {
      setUserNotice({ type: "error", text: "Please enter Full Name, Username, and Password." });
      return;
    }

    try {
      const { user: createdUser } = await adminRequest("POST", {
        ...newUserForm,
        minMargin: Number(newUserForm.minMargin) || 0,
      });
      setUsersList((prev) => [...prev, createdUser]);
      setUserNotice({ type: "success", text: `Account for "${createdUser.name}" created. They can sign in right away.` });
      logUserActivity(`GOD created new account: ${createdUser.username} (${createdUser.role}) with min margin ${createdUser.minMargin}%`);
      setNewUserForm({
        username: "",
        password: "",
        name: "",
        email: "",
        role: "Staff Agent",
        minMargin: 20,
        canSeeVendorCosts: true,
        canEditCatalog: false,
        canOverrideCosts: false,
        canEditPresets: false,
        canAdjustMargin: false,
        canSeeAllDashboardQuotes: false,
        canAccessDashboard: true,
      });
    } catch (err) {
      setUserNotice({ type: "error", text: err.message });
    }
  };

  const deleteUserAccount = async (userId) => {
    const target = usersList.find((u) => u.id === userId);
    if (!window.confirm(`Delete the account "${target?.username || ""}"? This cannot be undone.`)) return;
    try {
      await adminRequest("DELETE", { id: userId });
      setUsersList((prev) => prev.filter((u) => u.id !== userId));
      if (target) logUserActivity(`GOD deleted user account: ${target.username}`);
    } catch (err) {
      setUserNotice({ type: "error", text: err.message });
    }
  };

  const openEditRules = (user) => {
    setEditingUser(user);
    setEditDraft({
      name: user.name || "",
      role: user.role,
      minMargin: user.minMargin,
      canSeeVendorCosts: !!user.canSeeVendorCosts,
      canEditCatalog: !!user.canEditCatalog,
      canOverrideCosts: !!user.canOverrideCosts,
      canEditPresets: !!user.canEditPresets,
      canAdjustMargin: !!user.canAdjustMargin,
      canSeeAllDashboardQuotes: !!user.canSeeAllDashboardQuotes,
      canAccessDashboard: user.canAccessDashboard !== false,
    });
  };

  const closeEditRules = () => {
    setEditingUser(null);
    setEditDraft(null);
  };

  const saveUserRules = async () => {
    if (!editingUser || !editDraft) return;
    setEditBusy(true);
    try {
      const { user: updated } = await adminRequest("PATCH", {
        id: editingUser.id,
        rules: { ...editDraft, minMargin: Number(editDraft.minMargin) },
      });
      setUsersList((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setUserNotice({ type: "success", text: `Rules for "${updated.username}" were updated.` });
      logUserActivity(`GOD edited rules for: ${updated.username} (${updated.role}, min margin ${updated.minMargin}%)`);
      closeEditRules();
    } catch (err) {
      setUserNotice({ type: "error", text: err.message });
    } finally {
      setEditBusy(false);
    }
  };

  const resetUserPassword = async (user) => {
    const next = window.prompt(`New password for "${user.username}" (at least 8 characters):`);
    if (next === null) return;
    try {
      await adminRequest("PATCH", { id: user.id, password: next });
      setUserNotice({ type: "success", text: `Password for "${user.username}" was changed.` });
      logUserActivity(`GOD reset password for: ${user.username}`);
    } catch (err) {
      setUserNotice({ type: "error", text: err.message });
    }
  };

  const handleLogout = async () => {
    logUserActivity("Logged out");
    setImpersonatedUserId(null);
    setAuthNotice({ type: "", text: "" });
    if (supabase) await supabase.auth.signOut();
    setCurrentUser(null);
    setDataLoaded(false);
    setSavedHistory([]);
    setUsersList([]);
    setActivityLogs([]);
  };

  const loadQuoteById = (targetId) => {
    if (!targetId || !targetId.trim()) return;
    const cleanId = targetId.trim().toLowerCase();

    const found = savedHistory.find(
      (q) => q.id && q.id.toLowerCase().includes(cleanId)
    );

    if (!found) {
      setLoadNotice({ type: "error", text: `No saved quote found matching ID "${targetId.trim()}".` });
      setTimeout(() => setLoadNotice({ type: "", text: "" }), 4000);
      return;
    }

    if (!canSeeAllQuotes && found.savedBy !== currentUser?.username && found.pic !== currentUser?.name) {
      setLoadNotice({ type: "error", text: "Permission denied: You do not have access to this quote." });
      setTimeout(() => setLoadNotice({ type: "", text: "" }), 4000);
      return;
    }

    const existingIndex = quotes.findIndex((q) => q.id === found.id);
    if (existingIndex >= 0) {
      setActiveQuoteIndex(existingIndex);
      setLoadNotice({ type: "success", text: `Switched to active workspace tab for Quote ID: ${found.id}` });
    } else {
      setQuotes((prev) => [...prev, found]);
      setActiveQuoteIndex(quotes.length);
      setLoadNotice({ type: "success", text: `Loaded Quote ID: ${found.id} into workspace!` });
    }

    logUserActivity(`Loaded Quote ID ${found.id} into simulator`, found.id);
    setTimeout(() => setLoadNotice({ type: "", text: "" }), 4000);
  };

  const defaultConfigFor = (catId, itemName = "") => {
    const item = catalog.flatMap((c) => c.items).find((i) => i.name === itemName);
    const auto = getAutoRuleForItem(catId, itemName, item);
    const effectiveMode = item?.mode || auto.mode;
    return {
      included: false,
      mode: effectiveMode,
      qty: 0,
      capacity: item?.capacity ?? auto.capacity,
      threshold: item?.threshold ?? auto.threshold,
      surcharge: item?.surcharge ?? auto.surcharge,
      override: "",
    };
  };

  const getConfig = (id, catId, itemName = "") =>
    activeDay?.itemConfig?.[id] || defaultConfigFor(catId, itemName);

  const updateActiveDayConfig = (id, catId, itemName, patch) => {
    setDays((prev) =>
      prev.map((d, i) => {
        if (i !== activeDayIndex) return d;
        const currentCfg = d.itemConfig[id] || defaultConfigFor(catId, itemName);
        return {
          ...d,
          itemConfig: { ...d.itemConfig, [id]: { ...currentCfg, ...patch } },
        };
      })
    );
  };

  const setItemQty = (id, catId, itemName, val) => {
    const v = Math.max(0, val);
    updateActiveDayConfig(id, catId, itemName, { mode: "flat", qty: v });
    logUserActivity(`Set item "${itemName}" qty to ${v}`, currentQuote?.id);
  };

  const toggleInclude = (id, catId, itemName, cfg) => {
    const nextVal = !cfg.included;
    updateActiveDayConfig(id, catId, itemName, {
      included: nextVal,
      override: "",
    });
    logUserActivity(`${nextVal ? "Added" : "Removed"} item "${itemName}"`, currentQuote?.id);
  };

  const applyPresetShortcut = (preset) => {
    if (!preset || !preset.picks) return;
    const newConfig = { ...activeDay.itemConfig };

    preset.picks.forEach(([catId, itemName]) => {
      const foundItem = catalog
        .flatMap((c) => c.items)
        .find((i) => i.name === itemName || i.name.toLowerCase().includes(itemName.toLowerCase()));

      if (foundItem) {
        const auto = getAutoRuleForItem(catId, foundItem.name, foundItem);
        const mode = foundItem.mode || auto.mode;
        newConfig[foundItem.id] = {
          included: true,
          mode: mode,
          qty: mode === "flat" ? 1 : 0,
          capacity: foundItem.capacity ?? auto.capacity,
          threshold: foundItem.threshold ?? auto.threshold,
          surcharge: foundItem.surcharge ?? auto.surcharge,
          override: "",
        };
      }
    });

    setDays((prev) =>
      prev.map((d, i) => (i === activeDayIndex ? { ...d, itemConfig: newConfig, presetName: preset.label } : d))
    );
    logUserActivity(`Applied Preset Shortcut "${preset.label}" to Day ${activeDayIndex + 1}`, currentQuote?.id);
  };

  const handleSavePreset = (presetToSave) => {
    if (!presetToSave.label.trim()) return;
    setPresets((prev) =>
      prev.map((p) => (p.id === presetToSave.id ? presetToSave : p))
    );
    logUserActivity(`Updated Package Shortcut "${presetToSave.label}"`);
    setPresetQuery("");
    setEditingPreset(null);
  };

  const handleDeletePreset = (presetId) => {
    setPresets((prev) => prev.filter((p) => p.id !== presetId));
    logUserActivity(`Deleted Package Shortcut ${presetId}`);
  };

  const handleCreateNewPreset = () => {
    if (!newPresetForm.label.trim()) return;
    const created = {
      id: `preset-${Date.now()}`,
      label: newPresetForm.label.trim(),
      picks: newPresetForm.picks || [],
    };
    setPresets((prev) => [...prev, created]);
    logUserActivity(`Created new Package Shortcut "${created.label}"`);
    setNewPresetForm({ label: "", picks: [] });
  };

  const handleResetFactoryPresets = () => {
    setPresets(DEFAULT_PRESETS);
    logUserActivity("Reset Package Shortcuts to factory defaults");
  };

  const totals = useMemo(() => {
    let grandCost = 0;
    let totalLineCount = 0;
    const dayBreakdowns = days.map((day) => {
      let dayCost = 0;
      const selectedItems = [];

      catalog.forEach((cat) => {
        cat.items.forEach((item) => {
          const cfg =
            day.itemConfig?.[item.id] || defaultConfigFor(cat.id, item.name);
          if (isSelected(cfg)) {
            const cost = computeItemCost(item, cfg, totalPax, costPax);
            dayCost += cost;
            totalLineCount++;
            selectedItems.push({
              item,
              cat,
              cfg,
              cost,
              caption: ruleCaption(item, cfg, totalPax),
            });
          }
        });
      });

      (day.custom || []).forEach((c) => {
        const cost = c.mode === "pax" ? c.price * costPax : (c.qty || 1) * c.price;
        dayCost += cost;
        totalLineCount++;
        selectedItems.push({
          item: { id: c.id, name: c.name, price: c.price },
          cat: { id: "custom", title: "Custom Extra" },
          cfg: { mode: c.mode, qty: c.qty || 1 },
          cost,
          caption: `${idr(c.price)} (${c.mode === "pax" ? "pax" : "flat"})`,
        });
      });

      grandCost += dayCost;
      return { day, dayCost, selectedItems };
    });

    // Optional manual deal price per adult (agreed with the agent / PIC). When set it replaces
    // the margin-based price. Non-GOD users still cannot go below their minimum margin.
    const manual = Number(manualAdultPrice);
    const hasManual = manual > 0 && weightedPax > 0;
    const minAdultPrice = !isGodUser && weightedPax > 0 ? (grandCost * (1 + userMinMargin / 100)) / weightedPax : 0;
    const manualBelowMin = hasManual && manual < minAdultPrice - 0.5;
    const manualActive = hasManual && !manualBelowMin;

    const autoPrice = grandCost + grandCost * (margin / 100);
    const adultPricePax = manualActive ? manual : weightedPax > 0 ? autoPrice / weightedPax : 0;
    const grandPrice = manualActive ? manual * weightedPax : autoPrice;
    const grandProfit = grandPrice - grandCost;
    const childPricePax = adultPricePax * (kidsRate / 100);

    return {
      cost: grandCost,
      profit: grandProfit,
      price: grandPrice,
      adultPricePax,
      childPricePax,
      manualActive,
      manualBelowMin,
      effectiveMargin: grandCost > 0 ? (grandProfit / grandCost) * 100 : 0,
      lineCount: totalLineCount,
      dayBreakdowns,
    };
  }, [days, margin, totalPax, weightedPax, costPax, kidsRate, catalog, manualAdultPrice, isGodUser, userMinMargin]);

  const filteredCatalog = useMemo(() => {
    if (!query.trim()) return catalog;
    const q = query.toLowerCase();
    return catalog
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((i) => i.name.toLowerCase().includes(q)),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [query, catalog]);

  // Vendor list inside the Edit Package Shortcut popup: match item name or category title.
  const presetFilteredCatalog = useMemo(() => {
    const q = presetQuery.trim().toLowerCase();
    if (!q) return catalog;
    return catalog
      .map((cat) => ({
        ...cat,
        items: cat.title.toLowerCase().includes(q)
          ? cat.items
          : cat.items.filter((i) => i.name.toLowerCase().includes(q)),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [presetQuery, catalog]);

  const handleSaveCatalogItem = (updatedItem) => {
    setCatalog((prev) =>
      prev.map((cat) => ({
        ...cat,
        items: cat.items.map((item) => (item.id === updatedItem.id ? updatedItem : item)),
      }))
    );
    logUserActivity(`Updated vendor item "${updatedItem.name}" price to ${idr(updatedItem.price)}`);
    setEditingCatalogItem(null);
  };

  const handleAddNewItemToCategory = (catId) => {
    const form = newItemForms[catId];
    if (!form || !form.name.trim()) return;

    const newItem = {
      id: `${catId}-${Date.now()}`,
      name: form.name.trim(),
      price: Number(form.price) || 0,
      mode: form.mode || "pax",
      capacity: Number(form.capacity) || 4,
      threshold: Number(form.threshold) || 4,
      surcharge: form.surcharge === "" || form.surcharge == null ? 50000 : Number(form.surcharge),
    };

    setCatalog((prev) =>
      prev.map((cat) =>
        cat.id === catId ? { ...cat, items: [...cat.items, newItem] } : cat
      )
    );

    setNewItemForms({ ...newItemForms, [catId]: { name: "", price: "", mode: "pax", capacity: 4, threshold: 4, surcharge: 50000 } });
    logUserActivity(`Added new vendor item "${newItem.name}" to category ${catId}`);
  };

  const handleDeleteCatalogItem = (catId, itemId) => {
    setCatalog((prev) =>
      prev.map((cat) =>
        cat.id === catId ? { ...cat, items: cat.items.filter((i) => i.id !== itemId) } : cat
      )
    );
    logUserActivity(`Deleted vendor item ${itemId} from catalog`);
  };

  const handleAddNewCategory = () => {
    if (!newCatTitle.trim()) return;
    const newCat = {
      id: `cat-${Date.now()}`,
      title: newCatTitle.trim(),
      items: [],
    };
    setCatalog((prev) => [...prev, newCat]);
    setNewCatTitle("");
    logUserActivity(`Created new vendor category "${newCat.title}"`);
  };

  const handleResetFactoryCatalog = () => {
    setCatalog(DEFAULT_CATALOG);
    logUserActivity("Reset vendor catalog to factory default settings");
  };

  const formattedQuotationText = useMemo(() => {
    const info = [];
    if (currentQuote.id) info.push(`🆔 Quote ID: ${currentQuote.id}`);
    if (currentQuote.pic) info.push(`👤 PIC: ${currentQuote.pic}`);
    if (currentQuote.agent) info.push(`🏢 Agent / Channel: ${currentQuote.agent}`);
    info.push(`🗓 Tour Date: ${currentQuote.activityDate || "TBA"}`);
    info.push(`👥 Pax Count: ${adults} Adult(s)${kids > 0 ? `, ${kids} Child(ren) (${kidsRate}%)` : ""}${foc > 0 ? ` + ${foc} FOC` : ""}`);

    const itineraryIncl = totals.dayBreakdowns
      .map(({ day, selectedItems }) => {
        const labels = coreInclusionLabels(selectedItems);
        return `🗓 *${day.title}*\n${
          labels.length === 0 ? " • No items selected" : `✅ *Included:*\n${labels.map((l) => ` • ${l}`).join("\n")}`
        }`;
      })
      .join("\n\n");

    return fillTemplate(quoteTemplates.wq, {
      title: (currentQuote.title || "Tour").toUpperCase(),
      days_label: `${days.length} Day${days.length > 1 ? "s" : ""}`,
      quote_info: info.join("\n"),
      itinerary_incl: itineraryIncl,
      price_total: idr(totals.price),
      price_pax: idr(totals.adultPricePax),
      child_line: kids > 0 ? `👶 Child Price / pax (${kidsRate}%): ${idr(totals.childPricePax)}` : "",
    });
  }, [days, adults, kids, foc, kidsRate, totals, currentQuote, quoteTemplates]);

  const generateAiProposalPrompt = async () => {
    setIsGeneratingAi(true);
    setGeneratedAiProposal("✨ Connecting to Claude AI to generate custom proposal...");

    try {
      const apiUrl = "/api/ai";
      const { data: sessionData } = await supabase.auth.getSession();
      const aiToken = sessionData?.session?.access_token || "";
      const personaObj = AI_PERSONAS.find((p) => p.id === aiPersona);

      const promptText = `
System Master Rules: ${masterAiPrompt}
Sales Persona Tone: ${personaObj?.title} - ${personaObj?.description}
Output Language: ${aiLanguage}

Quote ID: ${currentQuote.id}
Activity Date: ${currentQuote.activityDate || "Flexible"}
Guests: ${adults} Adult(s)${kids > 0 ? `, ${kids} Child(ren)` : ""}

Itinerary Plan:
${totals.dayBreakdowns
  .map(
    ({ day, selectedItems }) =>
      `• ${day.title}:\n  ${
        selectedItems.length > 0
          ? selectedItems.map((i) => i.item.name).join(", ")
          : "Flexible exploration"
      }`
  )
  .join("\n")}

Package Total Price: ${idr(totals.price)}
Price Per Adult: ${idr(totals.adultPricePax)}
${kids > 0 ? `Price Per Child: ${idr(totals.childPricePax)}\n` : ""}

Write an enticing, structured, high-converting WhatsApp proposal using appropriate emojis and clear markdown.
`;

      const payload = {
        prompt: promptText,
        system: "You are an expert, warm, and high-converting Bali & Nusa Penida tour coordinator.",
      };

      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${aiToken}` },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      const text = data?.text;

      if (text) {
        setGeneratedAiProposal(text);
        logUserActivity(`Generated Live Claude AI Proposal (${aiPersona})`, currentQuote?.id);
      } else {
        throw new Error("Empty response");
      }
    } catch (err) {
      const selectedPersonaObj = AI_PERSONAS.find((p) => p.id === aiPersona);
      let prop = `🌟 *EXPLORE BALI & NUSA PENIDA - CUSTOM TOUR PROPOSAL* 🌟\n\n`;
      prop += `Dear Valued Guest,\nWe are thrilled to present your customized ${days.length}-day island itinerary!\n\n`;
      prop += `🆔 *Proposal Reference*: ${currentQuote.id}\n`;
      prop += `🗓 *Activity Date*: ${currentQuote.activityDate || "Flexible Date"}\n`;
      prop += `👥 *Group Size*: ${adults} Adult(s)${kids > 0 ? ` & ${kids} Child(ren)` : ""}\n\n`;

      totals.dayBreakdowns.forEach(({ day, selectedItems }) => {
        prop += `📍 *${day.title.toUpperCase()}*\n`;
        if (selectedItems.length === 0) {
          prop += ` • Flexible exploration and leisure time.\n`;
        } else {
          selectedItems.forEach(({ item }) => {
            prop += ` • ${item.name}\n`;
          });
        }
        prop += `\n`;
      });

      prop += `💰 *PACKAGE PRICE SUMMARY*\n`;
      prop += `• Total Package Investment: *${idr(totals.price)}*\n`;
      prop += `• Rate Per Adult Guest: *${idr(totals.adultPricePax)}*\n`;
      if (kids > 0) {
        prop += `• Rate Per Child Guest: *${idr(totals.childPricePax)}*\n`;
      }

      prop += `\n✨ *INCLUSIONS*: Private AC transport, fast boat tickets, driver/guide, entrance fees & snack box.\n`;
      prop += `📲 Contact ${currentQuote.pic || "our team"} to confirm your booking date!\n`;
      prop += `\n*Style Tone applied*: ${selectedPersonaObj?.title || "Warm Advisor"} (${aiLanguage})`;

      setGeneratedAiProposal(prop);
      logUserActivity(`Generated AI Proposal (${aiPersona}, ${aiLanguage})`, currentQuote?.id);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const buildTemplateText = useCallback(
    (tab, lang) => {
      const id = lang === "id";
      const L = id
        ? { date: "Tanggal tour", agent: "Agent", pic: "PIC", adult: "Dewasa", child: "Anak", total: "Total", day: "Hari", greet: "Halo", adults: "dewasa", kids: "anak" }
        : { date: "Tour date", agent: "Agent", pic: "PIC", adult: "Adult", child: "Child", total: "Total", day: "Day", greet: "Hello", adults: "adult(s)", kids: "child(ren)" };
      const isFree = (it) => !it.item.price || /^no\s/i.test(it.item.name);
      const dayList = totals.dayBreakdowns.map(({ day, selectedItems }) => ({
        title: day.title,
        items: selectedItems.filter((it) => !isFree(it)).map((it) => it.item.name),
      }));
      const dayHead = (d, i) => (/^(day|hari)\s*\d+$/i.test((d.title || "").trim()) ? `${L.day} ${i + 1}` : `${L.day} ${i + 1} - ${d.title}`);
      const itineraryPlain = dayList
        .map((d, i) => `${dayHead(d, i)}\n${d.items.map((n) => `- ${n}`).join("\n")}`)
        .join("\n\n");
      const waDayList = totals.dayBreakdowns.map(({ day, selectedItems }) => ({
        title: day.title,
        items: coreInclusionLabels(selectedItems),
      }));
      const itineraryWa = waDayList
        .map((d, i) => `*${dayHead(d, i)}*\n${d.items.map((n) => `• ${n}`).join("\n")}`)
        .join("\n\n");
      const uniqueNames = [];
      dayList.forEach((d) => d.items.forEach((n) => { if (!uniqueNames.includes(n)) uniqueNames.push(n); }));
      const uniqueWaNames = [];
      waDayList.forEach((d) => d.items.forEach((n) => { if (!uniqueWaNames.includes(n)) uniqueWaNames.push(n); }));

      const adultTotal = totals.adultPricePax * adults;
      const childTotal = totals.childPricePax * kids;
      const priceLines = [
        `${L.adult}: ${idr(totals.adultPricePax)} x ${adults} = ${idr(adultTotal)}`,
        ...(kids > 0 ? [`${L.child}: ${idr(totals.childPricePax)} x ${kids} = ${idr(childTotal)}`] : []),
        `${L.total}: ${idr(totals.price)}`,
      ].join("\n");

      const detailPairs = [
        [L.date, currentQuote.activityDate],
        [L.agent, currentQuote.agent],
        [L.pic, currentQuote.pic],
      ].filter(([, v]) => v);
      const paxText = `${adults} ${L.adults}${kids > 0 ? `, ${kids} ${L.kids}` : ""}${foc > 0 ? `, ${foc} FOC` : ""}`;
      const notes = templateNotes.trim();
      const vars = {
        title: currentQuote.title || "Tour",
        today: new Date().toLocaleDateString(id ? "id-ID" : "en-GB", { day: "numeric", month: "long", year: "numeric" }),
        details: detailPairs.map(([k, v]) => `${k}: ${v}`).join("\n"),
        details_wa: detailPairs.filter(([k]) => k !== L.pic).map(([k, v]) => `${k === L.date ? "🗓" : "🏢"} ${k}: ${v}`).join("\n"),
        greeting: currentQuote.agent ? `${L.greet} ${currentQuote.agent}` : L.greet,
        pax_text: paxText,
        days: String(days.length),
        itinerary: itineraryPlain,
        itinerary_wa: itineraryWa,
        notes: notes ? `\n${notes}\n` : "",
        inclusions: uniqueNames.map((n) => `- ${n}`).join("\n"),
        inclusions_wa: uniqueWaNames.map((n) => `• ${n}`).join("\n"),
        price_pax: idr(totals.adultPricePax),
        price_total: idr(totals.price),
        price_lines: priceLines,
        child_line: kids > 0 ? `${L.child}: ${idr(totals.childPricePax)} / pax\n` : "",
      };
      return fillTemplate(quoteTemplates[`${tab === "wa" ? "wa" : "quote"}_${lang}`], vars);
    },
    [totals, adults, kids, foc, currentQuote, templateNotes, days, quoteTemplates]
  );

  const saveQuoteToDatabase = (statusToSave = "Draft") => {
    const record = {
      ...currentQuote,
      status: statusToSave,
      savedBy: currentUser?.username || "agent",
      creatorRole: currentUser?.role || "Staff Agent",
      calculatedCost: totals.cost,
      calculatedProfit: totals.profit,
      calculatedPrice: totals.price,
      savedAt: new Date().toISOString(),
      confirmedAt: statusToSave === "Confirmed" ? new Date().toISOString() : currentQuote.confirmedAt,
    };

    updateCurrentQuote({ status: statusToSave, confirmedAt: record.confirmedAt });

    persistQuote(record);
    setSavedHistory((prev) => {
      const existingIdx = prev.findIndex((item) => item.id === record.id);
      if (existingIdx >= 0) {
        const nextArr = [...prev];
        nextArr[existingIdx] = record;
        return nextArr;
      }
      return [record, ...prev];
    });

    logUserActivity(`Saved Quote ID ${record.id} (${statusToSave}) with total price ${idr(totals.price)}`, record.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const updateQuoteStatusInDashboard = (quoteId, newStatus) => {
    const existing = savedHistory.find((item) => item.id === quoteId);
    if (existing) {
      persistQuote({
        ...existing,
        status: newStatus,
        confirmedAt: newStatus === "Confirmed" ? new Date().toISOString() : existing.confirmedAt,
      });
    }
    setSavedHistory((prev) =>
      prev.map((item) => {
        if (item.id === quoteId) {
          return {
            ...item,
            status: newStatus,
            confirmedAt: newStatus === "Confirmed" ? new Date().toISOString() : item.confirmedAt,
          };
        }
        return item;
      })
    );
    if (currentQuote.id === quoteId) {
      updateCurrentQuote({
        status: newStatus,
        confirmedAt: newStatus === "Confirmed" ? new Date().toISOString() : currentQuote.confirmedAt,
      });
    }
    logUserActivity(`Updated Quote status for ${quoteId} to "${newStatus}"`, quoteId);
  };

  const filteredHistory = useMemo(() => {
    if (canSeeAllQuotes) return savedHistory;
    return savedHistory.filter(
      (item) => item.savedBy === currentUser?.username || item.pic === currentUser?.name
    );
  }, [savedHistory, canSeeAllQuotes, currentUser]);

  const dashboardStats = useMemo(() => {
    const confirmed = filteredHistory.filter((item) => item.status === "Confirmed");
    const totalRev = confirmed.reduce((sum, item) => sum + (item.calculatedPrice || 0), 0);
    const totalProfit = confirmed.reduce((sum, item) => sum + (item.calculatedProfit || 0), 0);
    const totalSaved = filteredHistory.length;
    const totalConfirmed = confirmed.length;

    return { totalRev, totalProfit, totalSaved, totalConfirmed };
  }, [filteredHistory]);

  const stepBtn = (bg, color) => ({
    width: 26,
    height: 26,
    borderRadius: 8,
    border: "none",
    background: bg,
    color,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
  });

  if (!authReady) {
    return (
      <div style={{ background: THEME.bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: THEME.textMuted, fontFamily: "'Inter', sans-serif", fontSize: 14 }}>
        Loading…
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div
        style={{
          background: THEME.bg,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Inter', sans-serif",
          padding: 16,
        }}
      >
        <div
          style={{
            background: THEME.cardBg,
            borderRadius: 20,
            width: "100%",
            maxWidth: 420,
            padding: 24,
            boxShadow: "0 12px 32px rgba(0,0,0,0.25)",
            border: `1px solid ${THEME.border}`,
            position: "relative",
          }}
        >
          <button
            onClick={() => setThemeMode(isDark ? "light" : "dark")}
            title="Toggle Light / Dark Mode"
            style={{
              position: "absolute",
              top: 18,
              right: 18,
              background: COLORS.oceanLight,
              color: "#F4EEDD",
              border: "none",
              borderRadius: 10,
              padding: "6px 10px",
              fontSize: 11.5,
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            {isDark ? <Sun size={14} color="#FFD166" /> : <Moon size={14} color="#F4EEDD" />}
            {isDark ? "Light" : "Dark"}
          </button>

          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ display: "inline-flex", padding: 12, borderRadius: 16, background: COLORS.ocean, marginBottom: 10 }}>
              <Waves size={32} color={COLORS.coral} />
            </div>
            <h2 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontSize: 24, color: THEME.textMain }}>
              Tour HQ Portal
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: THEME.textMuted }}>
              Sign in to continue
            </p>
          </div>

          {authNotice.text ? (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                marginBottom: 16,
                fontSize: 12.5,
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: authNotice.type === "error" ? "#FFEBEE" : "#E8F5E9",
                color: authNotice.type === "error" ? "#C62828" : "#1B5E20",
                border: `1px solid ${authNotice.type === "error" ? "#EF9A9A" : "#A5D6A7"}`,
              }}
            >
              {authNotice.type === "error" ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
              <span>{authNotice.text}</span>
            </div>
          ) : null}

          <form onSubmit={handleLoginSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>
                Username or Email
              </label>
              <input
                type="text"
                required
                placeholder="Enter your username or email"
                autoComplete="username"
                value={authForm.username}
                onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: `1px solid ${THEME.border}`,
                  fontSize: 13,
                  boxSizing: "border-box",
                  background: "#FFFFFF",
                  color: "#132422",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: `1px solid ${THEME.border}`,
                  fontSize: 13,
                  boxSizing: "border-box",
                  background: "#FFFFFF",
                  color: "#132422",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              style={{
                marginTop: 8,
                padding: "12px",
                borderRadius: 10,
                border: "none",
                background: COLORS.ocean,
                color: "#F4EEDD",
                fontWeight: 700,
                fontSize: 14,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              {authBusy ? "Signing in…" : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        background: THEME.bg,
        minHeight: "100vh",
        fontFamily: "'Inter', sans-serif",
        color: THEME.textMain,
      }}
    >
      <div style={{ maxWidth: 960, margin: "0 auto", padding: "16px 16px 120px" }}>
        {/* Header Bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Waves size={26} color={COLORS.coral} strokeWidth={2.5} />
            <div>
              <h1
                style={{
                  fontFamily: "'Fraunces', serif",
                  fontWeight: 700,
                  fontSize: 22,
                  color: THEME.textMain,
                  margin: 0,
                  letterSpacing: "-0.01em",
                }}
              >
                Tour Costing & Booking HQ
              </h1>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
                <span style={{ color: THEME.textMuted, fontSize: 12, fontWeight: 600 }}>
                  Multi-User Workspaces & Activity Audit
                </span>
                <span
                  title="Cloud Sync Active"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: "2px 6px",
                    borderRadius: 6,
                    background: "#E8F5E9",
                    color: "#1B5E20",
                  }}
                >
                  <Wifi size={11} /> Cloud Live
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <button
              onClick={() => setThemeMode(isDark ? "light" : "dark")}
              title="Toggle Dark / Light Theme"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                background: COLORS.oceanLight,
                color: "#F4EEDD",
                border: `1px solid ${COLORS.coralSoft}`,
                borderRadius: 10,
                padding: "7px 11px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {isDark ? <Sun size={15} color="#FFD166" /> : <Moon size={15} color="#F4EEDD" />}
              <span>{isDark ? "Light" : "Dark"}</span>
            </button>

            {isRealGodUser && (
              <div
                style={{
                  background: impersonatedUserId ? COLORS.coral : COLORS.oceanLight,
                  padding: "5px 10px",
                  borderRadius: 10,
                  color: "#F4EEDD",
                  fontSize: 12,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  border: `1px solid ${impersonatedUserId ? "#F4EEDD" : COLORS.coralSoft}`,
                }}
              >
                <Eye size={14} color="#F4EEDD" />
                <span style={{ fontWeight: 700 }}>POV:</span>
                <select
                  value={impersonatedUserId || ""}
                  onChange={(e) => setImpersonatedUserId(e.target.value || null)}
                  style={{
                    padding: "3px 6px",
                    borderRadius: 6,
                    border: "none",
                    fontSize: 11.5,
                    fontWeight: 700,
                    background: "#FFFFFF",
                    color: COLORS.ink,
                    cursor: "pointer",
                  }}
                >
                  <option value="">⚡ Master GOD (Full Access)</option>
                  {usersList
                    .filter((u) => u.id !== currentUser.id)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        👁️ {u.name} ({u.role})
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div style={{ background: COLORS.oceanLight, padding: "6px 12px", borderRadius: 10, color: "#F4EEDD", fontSize: 12 }}>
              <span style={{ color: "#A3C2BD" }}>Viewing as: </span>
              <strong>{effectiveUser.name}</strong> ({effectiveUser.role})
            </div>

            <button
              onClick={handleLogout}
              title="Sign Out"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                background: COLORS.coral,
                color: "#F4EEDD",
                border: "none",
                borderRadius: 10,
                padding: "8px 12px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div style={{ display: "flex", gap: 6, background: COLORS.oceanLight, padding: 6, borderRadius: 14, marginBottom: 18, flexWrap: "wrap" }}>
          <button
            onClick={() => setCurrentPage("simulator")}
            style={{
              flex: 1,
              minWidth: 120,
              padding: "10px 12px",
              borderRadius: 10,
              border: "none",
              background: currentPage === "simulator" ? "#F4EEDD" : "transparent",
              color: currentPage === "simulator" ? COLORS.ink : "#F4EEDD",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
          >
            <Calculator size={16} color={currentPage === "simulator" ? COLORS.coral : "#F4EEDD"} />
            {!canSeeCosts ? "Simulator For Customer" : "Simulator"}
          </button>

          {canAccessDashboard && (
            <button
              onClick={() => setCurrentPage("dashboard")}
              style={{
                flex: 1,
                minWidth: 120,
                padding: "10px 12px",
                borderRadius: 10,
                border: "none",
                background: currentPage === "dashboard" ? "#F4EEDD" : "transparent",
                color: currentPage === "dashboard" ? COLORS.ink : "#F4EEDD",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <LayoutDashboard size={16} color={currentPage === "dashboard" ? COLORS.coral : "#F4EEDD"} />
              Dashboard ({filteredHistory.length})
            </button>
          )}

          {canEditCat && (
            <button
              onClick={() => setCurrentPage("catalog")}
              style={{
                flex: 1,
                minWidth: 120,
                padding: "10px 12px",
                borderRadius: 10,
                border: "none",
                background: currentPage === "catalog" ? "#F4EEDD" : "transparent",
                color: currentPage === "catalog" ? COLORS.ink : "#F4EEDD",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Database size={16} color={currentPage === "catalog" ? COLORS.coral : "#F4EEDD"} />
              Vendor Catalog & Presets
            </button>
          )}

          {isGodUser && (
            <button
              onClick={() => setCurrentPage("users")}
              style={{
                flex: 1,
                minWidth: 120,
                padding: "10px 12px",
                borderRadius: 10,
                border: "none",
                background: currentPage === "users" ? COLORS.coral : "transparent",
                color: "#F4EEDD",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <ShieldAlert size={16} color="#F4EEDD" />
              God Governance ({usersList.length})
            </button>
          )}
        </div>

        {currentPage === "simulator" && (
          <div>
            {/* Multi-Tab Workspace Switcher Bar */}
            <div style={{ display: "flex", gap: 6, marginBottom: 12, overflowX: "auto", paddingBottom: 4, alignItems: "center" }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: THEME.textMuted, whiteSpace: "nowrap" }}>
                Workspaces:
              </span>
              {quotes.map((q, qIdx) => (
                <div
                  key={q.id}
                  onClick={() => setActiveQuoteIndex(qIdx)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    background: qIdx === activeQuoteIndex ? COLORS.ocean : THEME.cardBg,
                    color: qIdx === activeQuoteIndex ? "#F4EEDD" : THEME.textMain,
                    border: `1px solid ${qIdx === activeQuoteIndex ? COLORS.coral : THEME.border}`,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    whiteSpace: "nowrap",
                  }}
                >
                  <Tag size={12} color={qIdx === activeQuoteIndex ? COLORS.coralSoft : THEME.textMuted} />
                  <span>{q.id}</span>
                  {quotes.length > 1 && (
                    <X
                      size={12}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCloseWorkspaceTab(qIdx);
                      }}
                      style={{ opacity: 0.7 }}
                    />
                  )}
                </div>
              ))}
              <button
                onClick={handleAddNewWorkspaceTab}
                style={{
                  padding: "6px 10px",
                  borderRadius: 8,
                  background: COLORS.profit,
                  color: "#FFF",
                  border: "none",
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  whiteSpace: "nowrap",
                }}
              >
                <Plus size={13} /> New Workspace
              </button>
            </div>

            {/* Workspace Header Bar */}
            <div style={{ background: COLORS.oceanLight, borderRadius: 16, padding: 12, marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#F4EEDD", fontWeight: 700, fontSize: 13.5 }}>
                  <Layers size={16} color={COLORS.coralSoft} />
                  Active Quote ID: <span style={{ color: "#FFD166", fontFamily: "monospace" }}>{currentQuote.id}</span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    onClick={() => { setTemplateOutput(buildTemplateText(templateTab, templateLang)); setShowQuoteTemplateModal(true); }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      background: COLORS.coral,
                      color: "#FFFFFF",
                      border: "none",
                      borderRadius: 8,
                      padding: "6px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <Copy size={13} /> Quote Template
                  </button>
                  <button
                    onClick={() => setShowAiDrawer(true)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      background: COLORS.ocean,
                      color: "#FFD166",
                      border: `1px solid ${COLORS.coralSoft}`,
                      borderRadius: 8,
                      padding: "6px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <Bot size={13} /> AI Proposal
                  </button>
                  <button
                    onClick={() => { setWaqOutput(formattedQuotationText); setWaqEditing(false); setShowWhatsappModal(true); }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      background: COLORS.ocean,
                      color: "#F4EEDD",
                      border: `1px solid ${COLORS.line}`,
                      borderRadius: 8,
                      padding: "6px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <MessageSquare size={13} /> WhatsApp Text
                  </button>
                  {canAccessDashboard && (
                    <button
                      onClick={() => saveQuoteToDatabase(currentQuote.status)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        background: COLORS.profit,
                        color: "#FFF",
                        border: "none",
                        borderRadius: 8,
                        padding: "6px 12px",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <Save size={13} /> {copied ? "Saved!" : "Save Quote"}
                    </button>
                  )}
                </div>
              </div>

              {/* Load Quote by ID Dropdown Bar */}
              <div style={{ marginTop: 10, borderTop: `1px dashed ${COLORS.ocean}`, paddingTop: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Folder size={14} color={COLORS.coralSoft} />
                <span style={{ fontSize: 12, color: "#F4EEDD", fontWeight: 600 }}>Load Saved Quote from Cloud:</span>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      loadQuoteById(e.target.value);
                    }
                  }}
                  style={{
                    flex: "1 1 240px",
                    padding: "6px 10px",
                    borderRadius: 8,
                    border: `1px solid ${COLORS.line}`,
                    fontSize: 12,
                    background: "#FFF",
                    color: COLORS.ink,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <option value="">-- Select Saved Quote to Load ({filteredHistory.length} Available) --</option>
                  {filteredHistory.map((hq) => (
                    <option key={hq.id} value={hq.id}>
                      [{hq.id}] {hq.title} {hq.pic ? `· PIC: ${hq.pic}` : ""} ({hq.activityDate || "TBA"}) - {hq.status || "Draft"}
                    </option>
                  ))}
                </select>
              </div>

              {loadNotice.text ? (
                <div
                  style={{
                    marginTop: 8,
                    padding: "6px 10px",
                    borderRadius: 6,
                    fontSize: 11.5,
                    fontWeight: 600,
                    background: loadNotice.type === "error" ? "#FFEBEE" : "#E8F5E9",
                    color: loadNotice.type === "error" ? "#C62828" : "#1B5E20",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {loadNotice.type === "error" ? <AlertCircle size={14} /> : <CheckCircle size={14} />}
                  <span>{loadNotice.text}</span>
                </div>
              ) : null}
            </div>

            {/* Metadata Card */}
            <div
              style={{
                background: THEME.cardBg,
                borderRadius: 16,
                padding: "14px 16px",
                border: `1px solid ${THEME.border}`,
                boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
                marginBottom: 14,
              }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMuted, marginBottom: 3 }}>
                    Person in Charge (PIC)
                  </label>
                  <input
                    type="text"
                    value={currentQuote.pic || ""}
                    onChange={(e) => updateCurrentQuote({ pic: e.target.value })}
                    placeholder="e.g. Wayman Lead"
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: `1px solid ${THEME.border}`,
                      fontSize: 12.5,
                      fontWeight: 600,
                      background: "#FFFFFF",
                      color: "#132422",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMuted, marginBottom: 3 }}>
                    Agent / Channel
                  </label>
                  <input
                    type="text"
                    value={currentQuote.agent || ""}
                    onChange={(e) => updateCurrentQuote({ agent: e.target.value })}
                    placeholder="e.g. Freelance Partner / B2B"
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: `1px solid ${THEME.border}`,
                      fontSize: 12.5,
                      fontWeight: 600,
                      background: "#FFFFFF",
                      color: "#132422",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMuted, marginBottom: 3 }}>
                    Tour Activity Date
                  </label>
                  <input
                    type="date"
                    value={currentQuote.activityDate || ""}
                    onChange={(e) => updateCurrentQuote({ activityDate: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: `1px solid ${THEME.border}`,
                      fontSize: 12.5,
                      fontWeight: 600,
                      background: "#FFFFFF",
                      color: "#132422",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMuted, marginBottom: 3 }}>
                    Quote Booking Status
                  </label>
                  <select
                    value={currentQuote.status || "Draft"}
                    onChange={(e) => updateCurrentQuote({ status: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: `1px solid ${THEME.border}`,
                      fontSize: 12.5,
                      fontWeight: 700,
                      background: "#FFFFFF",
                      color: currentQuote.status === "Confirmed" ? "#1B5E20" : "#132422",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Days Tabs Builder */}
            <div style={{ background: COLORS.oceanLight, borderRadius: 14, padding: "10px 12px", marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#F4EEDD", display: "flex", alignItems: "center", gap: 6 }}>
                  <CalendarDays size={16} color={COLORS.coralSoft} />
                  <span>Itinerary Days Builder ({days.length} Day{days.length > 1 ? "s" : ""}):</span>
                </div>
                <button
                  onClick={handleAddDay}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 6,
                    background: COLORS.coral,
                    color: "#FFF",
                    border: "none",
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Plus size={13} /> Add Day
                </button>
              </div>

              <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
                {days.map((d, idx) => (
                  <div
                    key={d.id}
                    onClick={() => setActiveDayIndex(idx)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 8,
                      background: idx === activeDayIndex ? "#F4EEDD" : COLORS.ocean,
                      color: idx === activeDayIndex ? COLORS.ink : "#F4EEDD",
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      whiteSpace: "nowrap",
                    }}
                  >
                    <span>{d.title}</span>
                    {days.length > 1 && (
                      <X
                        size={12}
                        color={idx === activeDayIndex ? COLORS.coral : "#F4EEDD"}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveDay(idx);
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="text"
                  value={activeDay.title}
                  onChange={(e) => handleUpdateDayTitle(e.target.value)}
                  placeholder="Rename Active Day Title (e.g. Day 1 - West Nusa Penida)"
                  style={{
                    flex: 1,
                    padding: "6px 10px",
                    borderRadius: 6,
                    border: `1px solid ${COLORS.line}`,
                    fontSize: 12,
                    background: "#FFF",
                    color: COLORS.ink,
                    fontWeight: 600,
                  }}
                />
              </div>
            </div>

            {/* Package Shortcuts Bar */}
            <div style={{ background: COLORS.oceanLight, borderRadius: 14, padding: "10px 14px", marginBottom: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#F4EEDD", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                <Sparkles size={14} color="#FFD166" />
                <span>Quick Package Shortcuts (1-Click Fill {activeDay.title}):</span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {presets.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => applyPresetShortcut(p)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 8,
                      border: "none",
                      background: COLORS.coral,
                      color: "#FFF",
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    + {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Guest Pax & Pricing Summary Card */}
            <div
              style={{
                background: THEME.cardBg,
                borderRadius: 18,
                padding: "18px",
                border: `1px solid ${THEME.border}`,
                boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                marginBottom: 18,
              }}
            >
              {/* Pax Stepper */}
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 14, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: THEME.textMain, fontWeight: 700, fontSize: 13 }}>
                  <Users size={16} color={COLORS.coral} />
                  <span>Guests:</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 12.5, color: THEME.textMuted, fontWeight: 700 }}>Adults</span>
                  <button onClick={() => setAdults((a) => Math.max(1, a - 1))} style={stepBtn(COLORS.deep, "#F4EEDD")}>
                    <Minus size={12} />
                  </button>
                  <span style={{ minWidth: 18, textAlign: "center", fontWeight: 700, color: THEME.textMain }}>{adults}</span>
                  <button onClick={() => setAdults((a) => a + 1)} style={stepBtn(COLORS.coral, "#F4EEDD")}>
                    <Plus size={12} />
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 12.5, color: THEME.textMuted, fontWeight: 700 }}>Kids</span>
                  <button onClick={() => setKids((k) => Math.max(0, k - 1))} style={stepBtn(COLORS.deep, "#F4EEDD")}>
                    <Minus size={12} />
                  </button>
                  <span style={{ minWidth: 18, textAlign: "center", fontWeight: 700, color: THEME.textMain }}>{kids}</span>
                  <button onClick={() => setKids((k) => k + 1)} style={stepBtn(COLORS.coral, "#F4EEDD")}>
                    <Plus size={12} />
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 12.5, color: THEME.textMuted, fontWeight: 700 }}>FOC / TL</span>
                  <button onClick={() => setFoc((f) => Math.max(0, f - 1))} style={stepBtn(COLORS.deep, "#F4EEDD")}>
                    <Minus size={12} />
                  </button>
                  <span style={{ minWidth: 18, textAlign: "center", fontWeight: 700, color: THEME.textMain }}>{foc}</span>
                  <button onClick={() => setFoc((f) => f + 1)} style={stepBtn(COLORS.coral, "#F4EEDD")}>
                    <Plus size={12} />
                  </button>
                </div>

                {kids > 0 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <span style={{ fontSize: 11.5, color: THEME.textMuted, fontWeight: 700 }}>Child Rate:</span>
                    <select
                      value={kidsRate}
                      onChange={(e) => setKidsRate(Number(e.target.value))}
                      style={{ padding: "2px 6px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 11.5, fontWeight: 700, background: "#FFF", color: COLORS.ink }}
                    >
                      <option value={50}>50%</option>
                      <option value={65}>65%</option>
                      <option value={75}>75%</option>
                      <option value={100}>100%</option>
                    </select>
                  </div>
                )}
              </div>

              {foc > 0 && (
                <div style={{ fontSize: 11.5, color: COLORS.coral, fontWeight: 700, marginTop: -6, marginBottom: 12 }}>
                  {foc} FOC / TL travel free: their cost is spread over the {adults + kids} paying guest{adults + kids > 1 ? "s" : ""}.
                </div>
              )}

              {/* Sell Price Display Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: THEME.textMuted, fontWeight: 700, textTransform: "uppercase" }}>
                    Total Sell Price ({days.length} Day{days.length > 1 ? "s" : ""})
                  </div>
                  <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 32, color: THEME.textMain, lineHeight: 1.1 }}>
                    {idr(totals.price)}
                  </div>
                </div>
              </div>

              {/* Per Pax Breakdown Cards */}
              <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
                <div style={{ flex: 1, background: THEME.cardDeepBg, padding: "10px 12px", borderRadius: 10, border: `1px solid ${THEME.border}` }}>
                  <div style={{ fontSize: 11, color: THEME.textMuted, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                    <span>Adult Price / pax</span>
                    {totals.manualActive && (
                      <span style={{ fontSize: 10, fontWeight: 700, color: "#FFF", background: COLORS.coral, borderRadius: 4, padding: "1px 6px" }}>MANUAL</span>
                    )}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 16, color: THEME.textMain }}>{idr(totals.adultPricePax)}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      inputMode="numeric"
                      value={manualAdultPrice ?? ""}
                      onChange={(e) => setManualAdultPrice(e.target.value)}
                      placeholder="Manual deal price (Rp)"
                      aria-label="Manual adult price per pax"
                      style={{ flex: 1, minWidth: 0, padding: "6px 8px", borderRadius: 8, border: `1px solid ${totals.manualBelowMin ? "#C62828" : THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                    />
                    {manualAdultPrice !== null && (
                      <button
                        type="button"
                        onClick={() => setManualAdultPrice(null)}
                        style={{ padding: "5px 8px", borderRadius: 8, background: "transparent", color: THEME.textMain, border: `1px solid ${THEME.border}`, fontSize: 11, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}
                      >
                        <RotateCcw size={11} /> Auto
                      </button>
                    )}
                  </div>
                  {totals.manualBelowMin && (
                    <div style={{ fontSize: 11, color: "#EF9A9A", fontWeight: 700, marginTop: 4 }}>
                      Below your minimum margin, so the automatic price is used.
                    </div>
                  )}
                </div>
                {kids > 0 && (
                  <div style={{ flex: 1, background: THEME.cardDeepBg, padding: "10px 12px", borderRadius: 10, border: `1px solid ${THEME.border}` }}>
                    <div style={{ fontSize: 11, color: THEME.textMuted, fontWeight: 700 }}>Child Price / pax ({kidsRate}%)</div>
                    <div style={{ fontWeight: 700, fontSize: 16, color: COLORS.coral }}>{idr(totals.childPricePax)}</div>
                  </div>
                )}
              </div>

              {/* Cost & Profit Margin Bar */}
              {canSeeCosts || canAdjustMargin ? (
                <div style={{ borderTop: `1px solid ${THEME.border}`, paddingTop: 12, paddingBottom: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <label style={{ fontSize: 12.5, fontWeight: 700, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                      <span>Profit Margin Target</span>
                      {!isGodUser && userMinMargin > 0 && (
                        <span style={{ fontSize: 11, color: COLORS.coral, fontWeight: 700 }}>(Min {userMinMargin}% enforced)</span>
                      )}
                    </label>
                    <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 18, color: COLORS.coral }}>{margin}%</span>
                  </div>
                  {totals.manualActive && (
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.coral, marginBottom: 6 }}>
                      Manual price is active, so the slider is ignored. Effective margin: {totals.effectiveMargin.toFixed(1)}%
                    </div>
                  )}
                  {canAdjustMargin ? (
                    <input
                      type="range"
                      min={isGodUser ? 0 : userMinMargin}
                      max={100}
                      value={margin}
                      onChange={(e) => setMargin(Number(e.target.value))}
                      style={{ width: "100%", display: "block" }}
                    />
                  ) : (
                    <div style={{ fontSize: 11.5, color: THEME.textMuted, fontWeight: 600 }}>
                      Margin is fixed for your account. Ask the admin if you need to adjust it.
                    </div>
                  )}
                  {canSeeCosts && (
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, color: THEME.textMain, marginTop: 8 }}>
                      <span>Vendor Cost: {idr(totals.cost)}</span>
                      <span style={{ color: COLORS.profit }}>Est. Profit: {idr(totals.profit)}</span>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {/* Custom Extra Item Builder */}
            <div style={{ background: THEME.cardBg, borderRadius: 14, padding: 12, marginBottom: 14, border: `1px solid ${THEME.border}` }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: THEME.textMain, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                <Plus size={14} color={COLORS.coral} />
                <span>Add Ad-Hoc Extra Expense to {activeDay.title}:</span>
              </div>
              <form onSubmit={handleAddCustomItem} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <input
                  type="text"
                  placeholder="Custom Item (e.g. Special Tip, Private Speedboat)"
                  value={customItemForm.name}
                  onChange={(e) => setCustomItemForm({ ...customItemForm, name: e.target.value })}
                  style={{ flex: 2, minWidth: 140, padding: "6px 8px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                />
                <input
                  type="number"
                  placeholder="Cost (IDR)"
                  value={customItemForm.price}
                  onChange={(e) => setCustomItemForm({ ...customItemForm, price: e.target.value })}
                  style={{ flex: 1, minWidth: 90, padding: "6px 8px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                />
                <select
                  value={customItemForm.mode}
                  onChange={(e) => setCustomItemForm({ ...customItemForm, mode: e.target.value })}
                  style={{ padding: "6px 8px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                >
                  <option value="flat">Flat Price</option>
                  <option value="pax">Per Pax</option>
                </select>
                <button type="submit" style={{ padding: "6px 12px", borderRadius: 6, background: COLORS.profit, color: "#FFF", border: "none", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
                  + Extra
                </button>
              </form>

              {/* Render custom extra items */}
              {(activeDay.custom || []).length > 0 && (
                <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
                  {activeDay.custom.map((c) => (
                    <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: THEME.cardDeepBg, padding: "4px 8px", borderRadius: 6, fontSize: 12 }}>
                      <span>✨ {c.name} ({idr(c.price)})</span>
                      <button onClick={() => handleRemoveCustomItem(c.id)} style={{ background: "none", border: "none", color: COLORS.coral, cursor: "pointer" }}>
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Itemized Vendor Pricing & Package Recap Breakdown */}
            <div
              style={{
                background: THEME.cardBg,
                borderRadius: 16,
                padding: 16,
                border: `1px solid ${THEME.border}`,
                boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                  borderBottom: `1px solid ${THEME.border}`,
                  paddingBottom: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <FileSpreadsheet size={18} color={COLORS.coral} />
                  <h3
                    style={{
                      margin: 0,
                      fontFamily: "'Fraunces', serif",
                      fontSize: 16,
                      color: THEME.textMain,
                    }}
                  >
                    Itemized Vendor Costing & Package Recap
                  </h3>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    background: COLORS.oceanLight,
                    color: "#F4EEDD",
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  {totals.lineCount} Selected Item{totals.lineCount !== 1 ? "s" : ""}
                </span>
              </div>

              {totals.lineCount === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "16px 10px",
                    color: THEME.textMuted,
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  No items added to this itinerary yet. Select from Quick Package Shortcuts above or browse the catalog below.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {totals.dayBreakdowns.map(({ day, dayCost, selectedItems }, dIdx) => (
                    <div
                      key={day.id || dIdx}
                      style={{
                        background: THEME.cardDeepBg,
                        borderRadius: 12,
                        padding: 12,
                        border: `1px solid ${THEME.border}`,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 8,
                          fontSize: 13,
                          fontWeight: 700,
                          color: THEME.textMain,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Calendar size={14} color={COLORS.coral} />
                          <span>{day.title}</span>
                        </div>
                        {canSeeCosts && (
                          <span style={{ fontSize: 12, color: COLORS.profit, fontWeight: 700 }}>
                            Day Net Cost: {idr(dayCost)}
                          </span>
                        )}
                      </div>

                      {selectedItems.length === 0 ? (
                        <div style={{ fontSize: 11.5, color: THEME.textMuted, fontStyle: "italic", paddingLeft: 12 }}>
                          No items selected for this day.
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          {selectedItems.map(({ item, cat, cfg, cost, caption }, iIdx) => (
                            <div
                              key={`${item.id}-${iIdx}`}
                              style={{
                                background: THEME.cardBg,
                                borderRadius: 8,
                                padding: "7px 10px",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                fontSize: 12,
                                border: `1px solid ${THEME.border}`,
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 700, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                  <span>{item.name}</span>
                                  <span
                                    style={{
                                      fontSize: 10,
                                      padding: "1px 5px",
                                      borderRadius: 4,
                                      background: COLORS.oceanLight,
                                      color: "#F4EEDD",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {cat.title}
                                  </span>
                                  {cfg.override ? (
                                    <span style={{ fontSize: 10, color: COLORS.coral, fontWeight: 700, background: "#FFEBEE", padding: "1px 4px", borderRadius: 4 }}>
                                      Overridden
                                    </span>
                                  ) : null}
                                </div>
                                {canSeeCosts && (
                                  <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 2 }}>
                                    {caption}
                                  </div>
                                )}
                                {canOverrideCost && cat.id !== "custom" && (
                                  <div style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
                                    <span style={{ fontSize: 10.5, color: COLORS.coral, fontWeight: 700 }}>Edit price:</span>
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder={String(Math.round(computeItemCost(item, { ...cfg, override: "" }, totalPax, weightedPax)))}
                                      value={cfg.override || ""}
                                      onChange={(e) => setDayItemOverride(day.id, item.id, cat.id, item.name, e.target.value)}
                                      style={{ width: 100, padding: "2px 4px", fontSize: 11, borderRadius: 4, border: `1px solid ${THEME.border}`, background: "#FFF", color: COLORS.ink }}
                                    />
                                    {cfg.override ? (
                                      <button
                                        onClick={() => setDayItemOverride(day.id, item.id, cat.id, item.name, "")}
                                        style={{ fontSize: 10.5, background: "none", border: "none", color: COLORS.coral, cursor: "pointer", fontWeight: 700, padding: 0 }}
                                      >
                                        Reset
                                      </button>
                                    ) : null}
                                  </div>
                                )}
                              </div>

                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                {canSeeCosts ? (
                                  <div style={{ textAlign: "right", fontWeight: 700, color: THEME.textMain, fontSize: 12.5 }}>
                                    {idr(cost)}
                                  </div>
                                ) : (
                                  <div style={{ fontSize: 11, color: COLORS.profit, fontWeight: 700 }}>
                                    Included ✓
                                  </div>
                                )}
                                <button
                                  onClick={() => handleRemoveItemFromDay(day.id, item.id, cat.id, item.name, cfg.mode)}
                                  title={`Remove ${item.name}`}
                                  style={{
                                    background: "none",
                                    border: "none",
                                    color: COLORS.coral,
                                    cursor: "pointer",
                                    padding: "2px 4px",
                                    borderRadius: 4,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  <X size={15} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Recap Summary Totals Box */}
                  {canSeeCosts && (
                    <div
                      style={{
                        background: COLORS.ocean,
                        borderRadius: 12,
                        padding: 12,
                        color: "#F4EEDD",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                        gap: 10,
                        marginTop: 4,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 10.5, color: "#A3C2BD", fontWeight: 700, textTransform: "uppercase" }}>
                          Total Net Cost
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>{idr(totals.cost)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10.5, color: "#A3C2BD", fontWeight: 700, textTransform: "uppercase" }}>
                          Margin ({totals.manualActive ? totals.effectiveMargin.toFixed(1) : margin}%)
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: COLORS.coralSoft }}>
                          + {idr(totals.profit)}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10.5, color: "#A3C2BD", fontWeight: 700, textTransform: "uppercase" }}>
                          Final Sell Price
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: "#FFD166" }}>
                          {idr(totals.price)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Search Input */}
            <div style={{ position: "relative", marginBottom: 12 }}>
              <Search size={15} color="#A3C2BD" style={{ position: "absolute", left: 12, top: 11 }} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search vendor items to add to ${activeDay.title}…`}
                style={{
                  width: "100%",
                  padding: "10px 12px 10px 34px",
                  borderRadius: 12,
                  border: `1px solid ${COLORS.oceanLight}`,
                  background: COLORS.ocean,
                  color: "#F4EEDD",
                  fontSize: 13.5,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            {/* Vendor Items Accordion Catalog */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {filteredCatalog.map((cat) => {
                const isOpen = open[cat.id] || query.trim().length > 0;

                return (
                  <div key={cat.id} style={{ background: COLORS.oceanLight, borderRadius: 14, overflow: "hidden", border: `1px solid ${COLORS.line}` }}>
                    <button
                      onClick={() => setOpen((o) => ({ ...o, [cat.id]: !o[cat.id] }))}
                      style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "13px 15px",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ textAlign: "left" }}>
                        <div style={{ color: "#F4EEDD", fontWeight: 700, fontSize: 14 }}>{cat.title}</div>
                      </div>
                      <ChevronDown
                        size={17}
                        color="#F4EEDD"
                        style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}
                      />
                    </button>

                    {isOpen && (
                      <div style={{ background: THEME.cardBg }}>
                        {cat.items.map((item) => {
                          const cfg = getConfig(item.id, cat.id, item.name);
                          const selected = isSelected(cfg);

                          return (
                            <div key={item.id} style={{ borderTop: `1px solid ${THEME.border}`, padding: "10px 15px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <div>
                                <div style={{ fontSize: 13, color: THEME.textMain, fontWeight: 600 }}>{item.name}</div>
                                {canSeeCosts && <div style={{ fontSize: 11.5, color: THEME.textMuted, fontWeight: 600 }}>{ruleCaption(item, cfg, totalPax)}</div>}
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                {cfg.mode === "flat" ? (
                                  <>
                                    <button onClick={() => setItemQty(item.id, cat.id, item.name, (cfg.qty || 0) - 1)} style={stepBtn(COLORS.deep, "#F4EEDD")}>
                                      <Minus size={12} />
                                    </button>
                                    <span style={{ minWidth: 16, textAlign: "center", fontSize: 13, fontWeight: 700, color: THEME.textMain }}>{cfg.qty || 0}</span>
                                    <button onClick={() => setItemQty(item.id, cat.id, item.name, (cfg.qty || 0) + 1)} style={stepBtn(COLORS.coral, "#F4EEDD")}>
                                      <Plus size={12} />
                                    </button>
                                  </>
                                ) : (
                                  <button onClick={() => toggleInclude(item.id, cat.id, item.name, cfg)} style={{ padding: "5px 12px", borderRadius: 8, border: "none", background: selected ? COLORS.profit : COLORS.coral, color: "#FFF", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                                    {selected ? "Selected ✓" : "+ Add"}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {currentPage === "dashboard" && canAccessDashboard && (
          <div>
            {/* Real-time Activity Audit Card */}
            {isGodUser && (
              <div style={{ background: THEME.cardBg, borderRadius: 16, padding: 16, marginBottom: 20, border: `1px solid ${THEME.border}`, boxShadow: "0 6px 18px rgba(0,0,0,0.1)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, color: THEME.textMain, fontWeight: 700, fontSize: 15 }}>
                    <Activity size={18} color={COLORS.coral} />
                    <span>Real-Time Team Activity Audit Stream</span>
                  </div>
                  <span style={{ fontSize: 11, background: COLORS.profit, color: "#FFF", padding: "2px 8px", borderRadius: 6, fontWeight: 700 }}>
                    Live Monitor
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 180, overflowY: "auto" }}>
                  {activityLogs.length === 0 ? (
                    <div style={{ fontSize: 12, color: THEME.textMuted, fontWeight: 600 }}>No active user simulator logs recorded yet.</div>
                  ) : (
                    activityLogs.map((log) => (
                      <div
                        key={log.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          background: THEME.cardDeepBg,
                          padding: "6px 10px",
                          borderRadius: 8,
                          fontSize: 12,
                          border: `1px solid ${THEME.border}`,
                        }}
                      >
                        <div>
                          <strong style={{ color: THEME.textMain }}>{log.userName}</strong> ({log.role}):{" "}
                          <span style={{ color: THEME.textMain }}>{log.action}</span>
                          {log.quoteId && (
                            <span style={{ marginLeft: 6, fontSize: 11, background: THEME.cardBg, padding: "1px 5px", borderRadius: 4, fontFamily: "monospace" }}>
                              [{log.quoteId}]
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: 11, color: THEME.textMuted, fontWeight: 600 }}>
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Dashboard Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 20 }}>
              <div style={{ background: THEME.cardBg, borderRadius: 14, padding: 16, border: `1px solid ${THEME.border}`, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: THEME.textMuted, fontSize: 12, fontWeight: 700 }}>
                  <TrendingUp size={16} color={COLORS.profit} />
                  Confirmed Revenue
                </div>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 700, color: THEME.textMain, marginTop: 4 }}>
                  {idr(dashboardStats.totalRev)}
                </div>
              </div>

              {canSeeCosts && (
                <div style={{ background: THEME.cardBg, borderRadius: 14, padding: 16, border: `1px solid ${THEME.border}`, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, color: THEME.textMuted, fontSize: 12, fontWeight: 700 }}>
                    <DollarSign size={16} color={COLORS.coral} />
                    Estimated Profit
                  </div>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 700, color: COLORS.profit, marginTop: 4 }}>
                    {idr(dashboardStats.totalProfit)}
                  </div>
                </div>
              )}

              <div style={{ background: THEME.cardBg, borderRadius: 14, padding: 16, border: `1px solid ${THEME.border}`, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: THEME.textMuted, fontSize: 12, fontWeight: 700 }}>
                  <CheckCircle2 size={16} color={COLORS.confirmedText} />
                  Confirmed Tours
                </div>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 700, color: THEME.textMain, marginTop: 4 }}>
                  {dashboardStats.totalConfirmed} / {dashboardStats.totalSaved}
                </div>
              </div>
            </div>

            {/* Saved Quotes Table */}
            <div style={{ background: THEME.cardBg, borderRadius: 16, padding: 16, border: `1px solid ${THEME.border}`, boxShadow: "0 6px 18px rgba(0,0,0,0.1)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontSize: 18, color: THEME.textMain }}>
                  Saved Quote & Booking History
                </h3>
              </div>

              {filteredHistory.length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px 10px", color: THEME.textMuted, fontSize: 13, fontWeight: 600 }}>
                  No saved quotes found in the database.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {filteredHistory.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        background: THEME.cardDeepBg,
                        borderRadius: 12,
                        padding: 12,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 10,
                        border: `1px solid ${THEME.border}`,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                          <Tag size={13} color={COLORS.coral} />
                          <span>{item.title}</span>
                          <span style={{ fontSize: 11, color: THEME.textMuted, background: THEME.cardBg, padding: "1px 6px", borderRadius: 4, fontFamily: "monospace" }}>
                            ID: {item.id}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: THEME.textMuted, marginTop: 4, fontWeight: 600 }}>
                          🗓 Date: <strong>{item.activityDate || "TBA"}</strong> · PIC: <strong>{item.pic || "N/A"}</strong> · Agent: <strong>{item.agent || "N/A"}</strong>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontWeight: 700, fontSize: 15, color: THEME.textMain }}>
                            {idr(item.calculatedPrice || 0)}
                          </div>
                          <select
                            value={item.status || "Draft"}
                            onChange={(e) => updateQuoteStatusInDashboard(item.id, e.target.value)}
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              borderRadius: 6,
                              padding: "2px 6px",
                              border: `1px solid ${THEME.border}`,
                              background: item.status === "Confirmed" ? "#E8F5E9" : "#FFF",
                              color: item.status === "Confirmed" ? "#1B5E20" : "#132422",
                            }}
                          >
                            <option value="Draft">Draft</option>
                            <option value="Sent">Sent</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {currentPage === "catalog" && canEditCat && (
          <div style={{ background: THEME.cardBg, borderRadius: 18, padding: 18, border: `1px solid ${THEME.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontSize: 20, color: THEME.textMain }}>
                  Vendor Catalog & Preset Manager
                </h2>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: THEME.textMuted, fontWeight: 600 }}>
                  Manage vendor prices, unit capacities, pricing rules, and 1-click package shortcuts.
                </p>
              </div>
              {isGodUser && (
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={handleResetFactoryPresets}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 8,
                      background: COLORS.coral,
                      color: "#FFF",
                      border: "none",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <RotateCcw size={13} /> Reset Presets
                  </button>
                  <button
                    onClick={handleResetFactoryCatalog}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 8,
                      background: COLORS.oceanLight,
                      color: "#F4EEDD",
                      border: "none",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <RotateCcw size={13} /> Reset Catalog
                  </button>
                </div>
              )}
            </div>

            {/* Quick Package Shortcuts Manager Section */}
            <div style={{ background: COLORS.oceanLight, borderRadius: 14, padding: 16, marginBottom: 20, border: `1px solid ${COLORS.line}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#F4EEDD", display: "flex", alignItems: "center", gap: 6 }}>
                  <Sparkles size={16} color="#FFD166" />
                  Quick Package Shortcuts Manager ({presets.length} Active Presets)
                </h3>
              </div>

              {/* List of Presets */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
                {presets.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      background: THEME.cardBg,
                      borderRadius: 10,
                      padding: "10px 14px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      border: `1px solid ${THEME.border}`,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                        <Tag size={13} color={COLORS.coral} />
                        {p.label}
                      </div>
                      <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 2, fontWeight: 600 }}>
                        Contains {p.picks ? p.picks.length : 0} item picks: {p.picks ? p.picks.map(([_, name]) => name).join(", ") : "None"}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        onClick={() => { setPresetQuery(""); setEditingPreset(p); }}
                        style={{ padding: "4px 8px", borderRadius: 6, background: COLORS.oceanLight, color: "#F4EEDD", border: "none", fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
                      >
                        <Pencil size={12} /> Edit Picks
                      </button>
                      <button
                        onClick={() => handleDeletePreset(p.id)}
                        style={{ background: "none", border: "none", color: COLORS.coral, cursor: "pointer" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add New Package Preset Shortcut Form */}
              <div style={{ background: THEME.cardDeepBg, borderRadius: 10, padding: 10, border: `1px solid ${THEME.border}`, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <input
                  type="text"
                  placeholder="New Package Shortcut Name (e.g. Snorkeling VIP Package)"
                  value={newPresetForm.label}
                  onChange={(e) => setNewPresetForm({ ...newPresetForm, label: e.target.value })}
                  style={{ flex: 1, padding: "7px 10px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFFFFF", color: "#132422" }}
                />
                <button
                  onClick={handleCreateNewPreset}
                  style={{ padding: "7px 12px", borderRadius: 8, background: COLORS.profit, color: "#FFF", border: "none", fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
                >
                  <Plus size={14} /> Create Package Shortcut
                </button>
              </div>
            </div>

            {/* Add New Vendor Category Form */}
            <div style={{ background: THEME.cardDeepBg, borderRadius: 12, padding: 12, marginBottom: 16, border: `1px solid ${THEME.border}`, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input
                type="text"
                placeholder="New Vendor Category Name (e.g. VIP Charters, Water Sports)"
                value={newCatTitle}
                onChange={(e) => setNewCatTitle(e.target.value)}
                style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12.5, background: "#FFFFFF", color: "#132422" }}
              />
              <button
                onClick={handleAddNewCategory}
                style={{ padding: "8px 14px", borderRadius: 8, background: COLORS.coral, color: "#FFF", border: "none", fontWeight: 700, fontSize: 12.5, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
              >
                <Plus size={14} /> Add Category
              </button>
            </div>

            {/* Vendor Categories & Items List */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {catalog.map((cat) => (
                <div key={cat.id} style={{ background: THEME.cardDeepBg, borderRadius: 14, padding: 14, border: `1px solid ${THEME.border}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                      <Package size={16} color={COLORS.coral} />
                      {cat.title} ({cat.items.length} Items)
                    </h3>
                  </div>

                  {/* Category Items Table */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
                    {cat.items.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          background: THEME.cardBg,
                          borderRadius: 8,
                          padding: "8px 12px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          border: `1px solid ${THEME.border}`,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: THEME.textMain }}>{item.name}</div>
                          <div style={{ fontSize: 11, color: THEME.textMuted, fontWeight: 600 }}>
                            Base Price: <strong>{idr(item.price)}</strong> · Rule: <strong>{item.mode || "Auto"}</strong>
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            onClick={() => setEditingCatalogItem({ ...item, catId: cat.id })}
                            style={{ padding: "4px 8px", borderRadius: 6, background: COLORS.oceanLight, color: "#F4EEDD", border: "none", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                          >
                            <Pencil size={12} /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteCatalogItem(cat.id, item.id)}
                            style={{ background: "none", border: "none", color: COLORS.coral, cursor: "pointer" }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add New Item Row in Category */}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", borderTop: `1px dashed ${THEME.border}`, paddingTop: 8 }}>
                    <input
                      type="text"
                      placeholder="Item Name"
                      value={newItemForms[cat.id]?.name || ""}
                      onChange={(e) =>
                        setNewItemForms({
                          ...newItemForms,
                          [cat.id]: { ...newItemForms[cat.id], name: e.target.value },
                        })
                      }
                      style={{ flex: 2, minWidth: 120, padding: "6px 8px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                    />
                    <input
                      type="number"
                      placeholder="Price (IDR)"
                      value={newItemForms[cat.id]?.price || ""}
                      onChange={(e) =>
                        setNewItemForms({
                          ...newItemForms,
                          [cat.id]: { ...newItemForms[cat.id], price: e.target.value },
                        })
                      }
                      style={{ flex: 1, minWidth: 90, padding: "6px 8px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                    />
                    <select
                      value={newItemForms[cat.id]?.mode || "pax"}
                      onChange={(e) =>
                        setNewItemForms({
                          ...newItemForms,
                          [cat.id]: { ...newItemForms[cat.id], mode: e.target.value },
                        })
                      }
                      style={{ padding: "6px 8px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                    >
                      <option value="pax">Per Pax</option>
                      <option value="unit">Per Unit</option>
                      <option value="flat">Flat / Qty</option>
                      <option value="tier">Tiered</option>
                    </select>
                    {(newItemForms[cat.id]?.mode || "pax") === "unit" && (
                      <>
                    <input
                      type="number"
                      min="1"
                      placeholder="Pax per unit"
                      title="Pax per unit"
                      value={newItemForms[cat.id]?.capacity ?? 4}
                      onChange={(e) =>
                        setNewItemForms({
                          ...newItemForms,
                          [cat.id]: { ...newItemForms[cat.id], capacity: e.target.value },
                        })
                      }
                      style={{ width: 110, padding: "6px 8px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                    />
                      </>
                    )}
                    {newItemForms[cat.id]?.mode === "tier" && (
                      <>
                    <input
                      type="number"
                      min="1"
                      placeholder="Base price covers up to (pax)"
                      title="Base price covers up to (pax)"
                      value={newItemForms[cat.id]?.threshold ?? 4}
                      onChange={(e) =>
                        setNewItemForms({
                          ...newItemForms,
                          [cat.id]: { ...newItemForms[cat.id], threshold: e.target.value },
                        })
                      }
                      style={{ width: 110, padding: "6px 8px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                    />
                    <input
                      type="number"
                      min="1"
                      placeholder="Extra per pax above that (IDR)"
                      title="Extra per pax above that (IDR)"
                      value={newItemForms[cat.id]?.surcharge ?? 50000}
                      onChange={(e) =>
                        setNewItemForms({
                          ...newItemForms,
                          [cat.id]: { ...newItemForms[cat.id], surcharge: e.target.value },
                        })
                      }
                      style={{ width: 110, padding: "6px 8px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                    />
                      </>
                    )}
                    <button
                      onClick={() => handleAddNewItemToCategory(cat.id)}
                      style={{ padding: "6px 12px", borderRadius: 6, background: COLORS.profit, color: "#FFF", border: "none", fontWeight: 700, fontSize: 12, cursor: "pointer" }}
                    >
                      + Item
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Edit Preset Shortcut Modal */}
            {editingPreset && (
              <div
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: "rgba(0,0,0,0.6)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 1000,
                  padding: 16,
                }}
              >
                <div style={{ background: THEME.cardBg, borderRadius: 16, padding: 20, maxWidth: 500, width: "100%", maxHeight: "85vh", overflowY: "auto", border: `1px solid ${THEME.border}`, boxShadow: "0 12px 32px rgba(0,0,0,0.3)" }}>
                  <h3 style={{ margin: "0 0 12px", fontSize: 16, color: THEME.textMain }}>
                    Edit Package Shortcut: {editingPreset.label}
                  </h3>

                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div>
                      <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Shortcut Label</label>
                      <input
                        type="text"
                        value={editingPreset.label}
                        onChange={(e) => setEditingPreset({ ...editingPreset, label: e.target.value })}
                        style={{ width: "100%", padding: "8px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12.5, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 6 }}>
                        Select Vendor Items to Include in Preset ({editingPreset.picks.length} selected):
                      </label>
                      <div style={{ position: "relative", marginBottom: 8 }}>
                        <Search size={14} color="#6B8782" style={{ position: "absolute", left: 10, top: 10 }} />
                        <input
                          type="text"
                          value={presetQuery}
                          onChange={(e) => setPresetQuery(e.target.value)}
                          placeholder="Search vendor or category (e.g. Arjuna, boat, lunch)…"
                          style={{ width: "100%", padding: "8px 30px 8px 30px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12.5, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                        />
                        {presetQuery && (
                          <button
                            type="button"
                            onClick={() => setPresetQuery("")}
                            aria-label="Clear search"
                            style={{ position: "absolute", right: 8, top: 8, background: "none", border: "none", color: "#6B8782", cursor: "pointer", padding: 0, display: "flex" }}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 260, overflowY: "auto", paddingRight: 4 }}>
                        {presetFilteredCatalog.length === 0 && (
                          <div style={{ fontSize: 12, color: THEME.textMuted, padding: 8 }}>No vendor items match &quot;{presetQuery}&quot;.</div>
                        )}
                        {presetFilteredCatalog.map((cat) => (
                          <div key={cat.id} style={{ background: THEME.cardDeepBg, padding: 8, borderRadius: 8 }}>
                            <div style={{ fontWeight: 700, fontSize: 12, color: COLORS.coral, marginBottom: 4 }}>{cat.title}</div>
                            {cat.items.map((i) => {
                              const isChecked = editingPreset.picks.some(([cId, name]) => cId === cat.id && name === i.name);
                              return (
                                <label key={i.id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: THEME.textMain, marginBottom: 4, cursor: "pointer" }}>
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setEditingPreset({
                                          ...editingPreset,
                                          picks: [...editingPreset.picks, [cat.id, i.name]],
                                        });
                                      } else {
                                        setEditingPreset({
                                          ...editingPreset,
                                          picks: editingPreset.picks.filter(([cId, name]) => !(cId === cat.id && name === i.name)),
                                        });
                                      }
                                    }}
                                  />
                                  {i.name} ({idr(i.price)})
                                </label>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <button
                        onClick={() => handleSavePreset(editingPreset)}
                        style={{ flex: 1, padding: "10px", borderRadius: 8, background: COLORS.profit, color: "#FFF", border: "none", fontWeight: 700, cursor: "pointer" }}
                      >
                        Save Package Shortcut
                      </button>
                      <button
                        onClick={() => { setPresetQuery(""); setEditingPreset(null); }}
                        style={{ padding: "10px 14px", borderRadius: 8, background: THEME.cardDeepBg, color: THEME.textMain, border: `1px solid ${THEME.border}`, fontWeight: 700, cursor: "pointer" }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Catalog Item Edit Overlay Modal */}
            {editingCatalogItem && (
              <div
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: "rgba(0,0,0,0.5)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 1000,
                  padding: 16,
                }}
              >
                <div style={{ background: THEME.cardBg, borderRadius: 16, padding: 20, maxWidth: 420, width: "100%", border: `1px solid ${THEME.border}`, boxShadow: "0 12px 32px rgba(0,0,0,0.3)" }}>
                  <h3 style={{ margin: "0 0 12px", fontSize: 16, color: THEME.textMain }}>
                    Edit Vendor Item: {editingCatalogItem.name}
                  </h3>

                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div>
                      <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Item Name</label>
                      <input
                        type="text"
                        value={editingCatalogItem.name}
                        onChange={(e) => setEditingCatalogItem({ ...editingCatalogItem, name: e.target.value })}
                        style={{ width: "100%", padding: "8px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12.5, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Vendor Base Price (IDR)</label>
                      <input
                        type="number"
                        value={editingCatalogItem.price}
                        onChange={(e) => setEditingCatalogItem({ ...editingCatalogItem, price: Number(e.target.value) })}
                        style={{ width: "100%", padding: "8px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12.5, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Pricing Mode</label>
                      <select
                        value={editingCatalogItem.mode || "pax"}
                        onChange={(e) => setEditingCatalogItem({ ...editingCatalogItem, mode: e.target.value })}
                        style={{ width: "100%", padding: "8px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12.5, background: "#FFF", color: "#132422" }}
                      >
                        <option value="pax">Per Pax</option>
                        <option value="unit">Per Unit (Capacity Based)</option>
                        <option value="flat">Flat Quantity Stepper</option>
                        <option value="tier">Tiered (Base + Extra Pax Surcharge)</option>
                      </select>
                    </div>

                    {editingCatalogItem.mode === "unit" && (
                      <div>
                        <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Unit Pax Capacity</label>
                        <input
                          type="number"
                          value={editingCatalogItem.capacity ?? 4}
                          onChange={(e) => setEditingCatalogItem({ ...editingCatalogItem, capacity: Number(e.target.value) })}
                          style={{ width: "100%", padding: "8px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12.5, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                        />
                      </div>
                    )}

                    {editingCatalogItem.mode === "tier" && (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: THEME.textMain, marginBottom: 2 }}>Base Pax Max</label>
                          <input
                            type="number"
                            value={editingCatalogItem.threshold ?? 2}
                            onChange={(e) => setEditingCatalogItem({ ...editingCatalogItem, threshold: Number(e.target.value) })}
                            style={{ width: "100%", padding: "6px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: THEME.textMain, marginBottom: 2 }}>Extra Surcharge (IDR)</label>
                          <input
                            type="number"
                            value={editingCatalogItem.surcharge ?? 50000}
                            onChange={(e) => setEditingCatalogItem({ ...editingCatalogItem, surcharge: Number(e.target.value) })}
                            style={{ width: "100%", padding: "6px", borderRadius: 6, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422" }}
                          />
                        </div>
                      </div>
                    )}

                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <button
                        onClick={() => handleSaveCatalogItem(editingCatalogItem)}
                        style={{ flex: 1, padding: "10px", borderRadius: 8, background: COLORS.profit, color: "#FFF", border: "none", fontWeight: 700, cursor: "pointer" }}
                      >
                        Save Changes
                      </button>
                      <button
                        onClick={() => setEditingCatalogItem(null)}
                        style={{ padding: "10px 14px", borderRadius: 8, background: THEME.cardDeepBg, color: THEME.textMain, border: `1px solid ${THEME.border}`, fontWeight: 700, cursor: "pointer" }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {currentPage === "users" && isGodUser && (
          <div style={{ background: THEME.cardBg, borderRadius: 18, padding: 18, border: `1px solid ${THEME.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <ShieldAlert size={26} color={COLORS.coral} />
              <div>
                <h2 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontSize: 20, color: THEME.textMain }}>
                  God Access Governance
                </h2>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: THEME.textMuted, fontWeight: 600 }}>
                  Create accounts, set profit margin limits, and customize role permissions.
                </p>
              </div>
            </div>

            {/* Account Registration Form */}
            <div style={{ background: THEME.cardDeepBg, borderRadius: 14, padding: 16, marginBottom: 20, border: `1px solid ${THEME.border}` }}>
              <h3 style={{ margin: "0 0 10px", fontSize: 14, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                <UserPlus size={16} color={COLORS.coral} /> Register New Team Account
              </h3>

              {userNotice.text ? (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    marginBottom: 12,
                    fontSize: 12,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    background: userNotice.type === "error" ? "#FFEBEE" : "#E8F5E9",
                    color: userNotice.type === "error" ? "#C62828" : "#1B5E20",
                    border: `1px solid ${userNotice.type === "error" ? "#EF9A9A" : "#A5D6A7"}`,
                  }}
                >
                  {userNotice.type === "error" ? <AlertCircle size={14} /> : <CheckCircle size={14} />}
                  <span>{userNotice.text}</span>
                </div>
              ) : null}

              <form onSubmit={handleGodCreateUser} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Full Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Freelance Partner"
                      value={newUserForm.name}
                      onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                      style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Username</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. alex2026"
                      value={newUserForm.username}
                      onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                      style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Initial Password</label>
                    <input
                      type="text"
                      required
                      placeholder="Set account password"
                      value={newUserForm.password}
                      onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                      style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Role Class</label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                      style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12, fontWeight: 600, background: "#FFF", color: "#132422" }}
                    >
                      <option value="Staff Agent">Staff Agent</option>
                      <option value="Freelance Sales">Freelance Sales</option>
                      <option value="Partner Agency / B2B Reseller">Partner Agency / B2B Reseller</option>
                      <option value="Tour Guide / Field Lead">Tour Guide / Field Lead</option>
                      <option value="Operations & Finance">Operations & Finance</option>
                      <option value="Admin Manager">Admin Manager</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Min Profit Margin (%)</label>
                    <input
                      type="number"
                      value={newUserForm.minMargin}
                      onChange={(e) => setNewUserForm({ ...newUserForm, minMargin: e.target.value })}
                      style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                    />
                  </div>
                </div>

                {/* Granular Permission Toggles */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 8, borderTop: `1px dashed ${THEME.border}`, paddingTop: 10 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={newUserForm.canSeeVendorCosts}
                      onChange={(e) => setNewUserForm({ ...newUserForm, canSeeVendorCosts: e.target.checked })}
                    />
                    Can View Vendor Costs & Margins
                  </label>

                  <label style={{ fontSize: 11.5, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={newUserForm.canEditCatalog}
                      onChange={(e) => setNewUserForm({ ...newUserForm, canEditCatalog: e.target.checked })}
                    />
                    Can Edit Vendor Catalog
                  </label>

                  <label style={{ fontSize: 11.5, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={newUserForm.canEditPresets}
                      onChange={(e) => setNewUserForm({ ...newUserForm, canEditPresets: e.target.checked })}
                    />
                    Can Edit Package Presets
                  </label>

                  <label style={{ fontSize: 11.5, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={newUserForm.canAdjustMargin}
                      onChange={(e) => setNewUserForm({ ...newUserForm, canAdjustMargin: e.target.checked })}
                    />
                    Can Adjust Profit Margin Slider
                  </label>

                  <label style={{ fontSize: 11.5, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={newUserForm.canOverrideCosts}
                      onChange={(e) => setNewUserForm({ ...newUserForm, canOverrideCosts: e.target.checked })}
                    />
                    Can Edit Item Prices (Override Cost)
                  </label>

                  <label style={{ fontSize: 11.5, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={newUserForm.canSeeAllDashboardQuotes}
                      onChange={(e) => setNewUserForm({ ...newUserForm, canSeeAllDashboardQuotes: e.target.checked })}
                    />
                    Can View All Company Quotes
                  </label>

                  <label style={{ fontSize: 11.5, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={newUserForm.canAccessDashboard}
                      onChange={(e) => setNewUserForm({ ...newUserForm, canAccessDashboard: e.target.checked })}
                    />
                    Can Access Personal Dashboard
                  </label>
                </div>

                <button
                  type="submit"
                  style={{
                    padding: "10px",
                    borderRadius: 8,
                    border: "none",
                    background: COLORS.coral,
                    color: "#FFF",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <UserPlus size={15} /> Create & Publish Account
                </button>
              </form>
            </div>

            {/* Accounts Directory */}
            <h3 style={{ margin: "0 0 10px", fontSize: 15, color: THEME.textMain }}>
              Registered Accounts Directory ({usersList.length})
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {usersList.map((user) => (
                <div
                  key={user.id}
                  style={{
                    background: THEME.cardDeepBg,
                    borderRadius: 10,
                    padding: "10px 14px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    border: `1px solid ${THEME.border}`,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                      <User size={14} color={COLORS.coral} />
                      <span>{user.name}</span>
                      <span style={{ fontSize: 11, color: THEME.textMuted, background: THEME.cardBg, padding: "1px 6px", borderRadius: 4 }}>
                        @{user.username}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 6px", borderRadius: 4, background: COLORS.oceanLight, color: "#F4EEDD" }}>
                        {user.role}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 4, fontWeight: 600 }}>
                      Min Margin: {user.minMargin}% · Email: {user.email}
                    </div>
                  </div>

                  {isGodUser && user.id !== currentUser.id && (
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        onClick={() => resetUserPassword(user)}
                        style={{ padding: "4px 8px", borderRadius: 6, background: COLORS.oceanLight, color: "#F4EEDD", border: "none", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                      >
                        Reset Password
                      </button>
                      <button
                        onClick={() => openEditRules(user)}
                        style={{ padding: "4px 8px", borderRadius: 6, background: COLORS.oceanLight, color: "#F4EEDD", border: "none", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                      >
                        Edit Rules
                      </button>
                      <button
                        onClick={() => deleteUserAccount(user.id)}
                        style={{ background: "none", border: "none", color: COLORS.coral, cursor: "pointer" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {editingUser && editDraft && (
          <div
            style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.65)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}
          >
            <div
              style={{ background: THEME.cardBg, borderRadius: 20, padding: 24, maxWidth: 560, width: "100%", maxHeight: "92vh", overflowY: "auto", border: `1px solid ${THEME.border}`, boxShadow: "0 16px 40px rgba(0,0,0,0.35)" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontSize: 19, color: THEME.textMain }}>
                  Edit Rules - @{editingUser.username}
                </h3>
                <button onClick={closeEditRules} style={{ background: "none", border: "none", color: THEME.textMuted, cursor: "pointer" }}>
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Full Name</label>
                  <input
                    value={editDraft.name}
                    onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                    style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Role Class</label>
                  <select
                    value={editDraft.role}
                    onChange={(e) => setEditDraft({ ...editDraft, role: e.target.value })}
                    style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12, fontWeight: 600, background: "#FFF", color: "#132422" }}
                  >
                    <option value="Staff Agent">Staff Agent</option>
                    <option value="Freelance Sales">Freelance Sales</option>
                    <option value="Partner Agency / B2B Reseller">Partner Agency / B2B Reseller</option>
                    <option value="Tour Guide / Field Lead">Tour Guide / Field Lead</option>
                    <option value="Operations & Finance">Operations & Finance</option>
                    <option value="Admin Manager">Admin Manager</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>Min Profit Margin (%)</label>
                  <input
                    type="number"
                    value={editDraft.minMargin}
                    onChange={(e) => setEditDraft({ ...editDraft, minMargin: e.target.value })}
                    style={{ width: "100%", padding: "7px 9px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 8, borderTop: `1px dashed ${THEME.border}`, paddingTop: 10 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={!!editDraft.canSeeVendorCosts}
                    onChange={(e) => setEditDraft({ ...editDraft, canSeeVendorCosts: e.target.checked })}
                  />
                  Can View Vendor Costs & Margins
                </label>

                <label style={{ fontSize: 12, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={!!editDraft.canEditCatalog}
                    onChange={(e) => setEditDraft({ ...editDraft, canEditCatalog: e.target.checked })}
                  />
                  Can Edit Vendor Catalog
                </label>

                <label style={{ fontSize: 12, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={!!editDraft.canEditPresets}
                    onChange={(e) => setEditDraft({ ...editDraft, canEditPresets: e.target.checked })}
                  />
                  Can Edit Package Presets
                </label>

                <label style={{ fontSize: 12, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={!!editDraft.canAdjustMargin}
                    onChange={(e) => setEditDraft({ ...editDraft, canAdjustMargin: e.target.checked })}
                  />
                  Can Adjust Profit Margin Slider
                </label>

                <label style={{ fontSize: 12, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={!!editDraft.canOverrideCosts}
                    onChange={(e) => setEditDraft({ ...editDraft, canOverrideCosts: e.target.checked })}
                  />
                  Can Edit Item Prices (Override Cost)
                </label>

                <label style={{ fontSize: 12, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={!!editDraft.canSeeAllDashboardQuotes}
                    onChange={(e) => setEditDraft({ ...editDraft, canSeeAllDashboardQuotes: e.target.checked })}
                  />
                  Can View All Company Quotes
                </label>

                <label style={{ fontSize: 12, fontWeight: 600, color: THEME.textMain, display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={!!editDraft.canAccessDashboard}
                    onChange={(e) => setEditDraft({ ...editDraft, canAccessDashboard: e.target.checked })}
                  />
                  Can Access Personal Dashboard
                </label>
              </div>

              {(editDraft.role === "Freelance Sales" || editDraft.role === "Partner Agency / B2B Reseller") && (
                <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 10, lineHeight: 1.5 }}>
                  Freelance and partner roles never see vendor costs and cannot edit the catalog, presets or company quotes, whatever is ticked here.
                </div>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                <button
                  onClick={saveUserRules}
                  disabled={editBusy}
                  style={{ padding: "9px 18px", borderRadius: 8, background: COLORS.coral, color: "#FFF", border: "none", fontSize: 13, fontWeight: 700, cursor: editBusy ? "default" : "pointer", opacity: editBusy ? 0.6 : 1 }}
                >
                  {editBusy ? "Saving..." : "Save rules"}
                </button>
                <button
                  onClick={closeEditRules}
                  style={{ padding: "9px 18px", borderRadius: 8, background: "transparent", color: THEME.textMuted, border: `1px solid ${THEME.border}`, fontSize: 13, fontWeight: 700, cursor: "pointer" }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {showQuoteTemplateModal && (
          <div
            style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.65)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}
          >
            <div
              style={{ background: THEME.cardBg, borderRadius: 20, padding: 24, maxWidth: 700, width: "100%", maxHeight: "92vh", overflowY: "auto", border: `1px solid ${THEME.border}`, boxShadow: "0 16px 40px rgba(0,0,0,0.35)" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontSize: 20, color: THEME.textMain }}>Quote Template</h3>
                <button onClick={() => { setShowQuoteTemplateModal(false); setTemplateEditing(false); }} style={{ background: "none", border: "none", color: THEME.textMuted, cursor: "pointer" }}>
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
                {[["quote", "Quote"], ["wa", "WhatsApp"]].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => { setTemplateTab(key); setTemplateEditing(false); setTemplateOutput(buildTemplateText(key, templateLang)); }}
                    style={{ padding: "6px 14px", borderRadius: 8, border: `1px solid ${templateTab === key ? COLORS.coral : THEME.border}`, background: templateTab === key ? COLORS.coral : "transparent", color: templateTab === key ? "#FFF" : THEME.textMain, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                  >
                    {label}
                  </button>
                ))}
                <span style={{ width: 12 }} />
                {[["en", "English"], ["id", "Indonesia"]].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => { setTemplateLang(key); setTemplateEditing(false); setTemplateOutput(buildTemplateText(templateTab, key)); }}
                    style={{ padding: "6px 14px", borderRadius: 8, border: `1px solid ${templateLang === key ? COLORS.coral : THEME.border}`, background: templateLang === key ? COLORS.coral : "transparent", color: templateLang === key ? "#FFF" : THEME.textMain, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>
                  Route / highlights / notes (optional, added to the itinerary):
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Kelingking, Angel's Billabong, Broken Beach, Crystal Bay. Pick-up 07:00."
                  value={templateNotes}
                  onChange={(e) => setTemplateNotes(e.target.value)}
                  style={{ width: "100%", padding: 10, borderRadius: 10, border: `1px solid ${THEME.border}`, fontSize: 12.5, background: "#FFFFFF", color: "#132422", boxSizing: "border-box" }}
                />
              </div>

              {!templateEditing ? (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, gap: 6, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: THEME.textMain }}>Result (you can edit this text before copying):</span>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        onClick={() => setTemplateOutput(buildTemplateText(templateTab, templateLang))}
                        style={{ padding: "4px 10px", borderRadius: 6, background: "transparent", color: THEME.textMain, border: `1px solid ${THEME.border}`, fontSize: 11, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
                      >
                        <RotateCcw size={12} /> Refresh from quote
                      </button>
                      <button
                        onClick={async () => {
                          const success = await copyToClipboard(templateOutput);
                          if (success) {
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }
                        }}
                        style={{ padding: "4px 10px", borderRadius: 6, background: COLORS.profit, color: "#FFF", border: "none", fontSize: 11, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
                      >
                        <Copy size={12} /> {copied ? "Copied!" : "Copy"}
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={18}
                    value={templateOutput}
                    onChange={(e) => setTemplateOutput(e.target.value)}
                    style={{ width: "100%", padding: 12, borderRadius: 10, border: `1px solid ${THEME.border}`, fontSize: 12, background: THEME.cardDeepBg, color: THEME.textMain, fontFamily: "monospace", boxSizing: "border-box" }}
                  />
                  {canEditPresets && (
                    <button
                      onClick={() => { setTemplateDraft(quoteTemplates[`${templateTab}_${templateLang}`]); setTemplateEditing(true); }}
                      style={{ marginTop: 10, padding: "6px 12px", borderRadius: 8, background: "transparent", color: THEME.textMain, border: `1px dashed ${THEME.border}`, fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                    >
                      <Pencil size={12} /> Edit this template (shared with the whole team)
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>
                    Editing the {templateTab === "wa" ? "WhatsApp" : "Quote"} template ({templateLang === "id" ? "Indonesia" : "English"}). Everyone sees the change.
                  </div>
                  <div style={{ fontSize: 11, color: THEME.textMuted, marginBottom: 6, lineHeight: 1.5 }}>
                    Placeholders filled automatically: {TEMPLATE_PLACEHOLDERS.join("  ")}
                  </div>
                  <textarea
                    rows={18}
                    value={templateDraft}
                    onChange={(e) => setTemplateDraft(e.target.value)}
                    style={{ width: "100%", padding: 12, borderRadius: 10, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFFFFF", color: "#132422", fontFamily: "monospace", boxSizing: "border-box" }}
                  />
                  <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                    <button
                      onClick={() => {
                        const key = `${templateTab}_${templateLang}`;
                        setQuoteTemplates((prev) => ({ ...prev, [key]: templateDraft }));
                        logUserActivity(`Edited shared ${key} template`, currentQuote?.id);
                        setTemplateEditing(false);
                      }}
                      style={{ padding: "8px 16px", borderRadius: 8, background: COLORS.coral, color: "#FFF", border: "none", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                    >
                      Save template
                    </button>
                    <button
                      onClick={() => setTemplateDraft(DEFAULT_QUOTE_TEMPLATES[`${templateTab}_${templateLang}`])}
                      style={{ padding: "8px 16px", borderRadius: 8, background: "transparent", color: THEME.textMain, border: `1px solid ${THEME.border}`, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                    >
                      Restore default
                    </button>
                    <button
                      onClick={() => setTemplateEditing(false)}
                      style={{ padding: "8px 16px", borderRadius: 8, background: "transparent", color: THEME.textMuted, border: `1px solid ${THEME.border}`, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {showAiDrawer && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              padding: 16,
            }}
          >
            <div
              style={{
                background: THEME.cardBg,
                borderRadius: 20,
                padding: 24,
                maxWidth: 600,
                width: "100%",
                maxHeight: "90vh",
                overflowY: "auto",
                border: `1px solid ${THEME.border}`,
                boxShadow: "0 16px 40px rgba(0,0,0,0.35)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Bot size={22} color={COLORS.coral} />
                  <h3 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontSize: 20, color: THEME.textMain }}>
                    AI Tour Proposal Generator
                  </h3>
                </div>
                <button onClick={() => setShowAiDrawer(false)} style={{ background: "none", border: "none", color: THEME.textMuted, cursor: "pointer" }}>
                  <X size={20} />
                </button>
              </div>

              {/* Persona Selection */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: THEME.textMain, marginBottom: 6 }}>
                  Select Sales Persona Tone:
                </label>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {AI_PERSONAS.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setAiPersona(p.id)}
                      style={{
                        padding: "8px 12px",
                        borderRadius: 10,
                        border: `1px solid ${aiPersona === p.id ? COLORS.coral : THEME.border}`,
                        background: aiPersona === p.id ? THEME.cardDeepBg : "transparent",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 13, color: THEME.textMain }}>{p.title}</div>
                      <div style={{ fontSize: 11, color: THEME.textMuted }}>{p.description}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Language Selection */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>
                  Target Proposal Language:
                </label>
                <select
                  value={aiLanguage}
                  onChange={(e) => setAiLanguage(e.target.value)}
                  style={{ width: "100%", padding: "8px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 12.5, background: "#FFF", color: "#132422" }}
                >
                  {AI_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>{lang}</option>
                  ))}
                </select>
              </div>

              {/* GOD Master System Instructions Editor */}
              {isGodUser && (
                <div style={{ marginBottom: 14, borderTop: `1px dashed ${THEME.border}`, paddingTop: 10 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 700, color: COLORS.coral, marginBottom: 4 }}>
                    <Key size={13} /> Master AI System Prompt Rules (GOD Only)
                  </label>
                  <textarea
                    rows={3}
                    value={masterAiPrompt}
                    onChange={(e) => setMasterAiPrompt(e.target.value)}
                    style={{ width: "100%", padding: "8px", borderRadius: 8, border: `1px solid ${THEME.border}`, fontSize: 11.5, background: "#FFF", color: "#132422", boxSizing: "border-box" }}
                  />
                </div>
              )}

              <button
                onClick={generateAiProposalPrompt}
                disabled={isGeneratingAi}
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: 10,
                  background: COLORS.coral,
                  color: "#FFF",
                  fontWeight: 700,
                  fontSize: 13.5,
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                <Sparkles size={16} /> {isGeneratingAi ? "Generating Proposal..." : "Generate AI Proposal"}
              </button>

              {/* Output Preview */}
              {generatedAiProposal && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: THEME.textMain }}>Generated Proposal Output:</span>
                    <button
                      onClick={async () => {
                        const success = await copyToClipboard(generatedAiProposal);
                        if (success) {
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }
                      }}
                      style={{ padding: "4px 8px", borderRadius: 6, background: COLORS.profit, color: "#FFF", border: "none", fontSize: 11, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
                    >
                      <Copy size={12} /> {copied ? "Copied!" : "Copy Proposal"}
                    </button>
                  </div>
                  <pre
                    style={{
                      background: THEME.cardDeepBg,
                      padding: 12,
                      borderRadius: 10,
                      border: `1px solid ${THEME.border}`,
                      fontSize: 12,
                      color: THEME.textMain,
                      whiteSpace: "pre-wrap",
                      fontFamily: "monospace",
                      maxHeight: 280,
                      overflowY: "auto",
                    }}
                  >
                    {generatedAiProposal}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {showWhatsappModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              padding: 16,
            }}
          >
            <div
              style={{
                background: THEME.cardBg,
                borderRadius: 20,
                padding: 20,
                maxWidth: 540,
                width: "100%",
                maxHeight: "85vh",
                overflowY: "auto",
                border: `1px solid ${THEME.border}`,
                boxShadow: "0 16px 40px rgba(0,0,0,0.35)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <MessageSquare size={20} color={COLORS.coral} />
                  <h3 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontSize: 18, color: THEME.textMain }}>
                    Formatted WhatsApp Quotation
                  </h3>
                </div>
                <button onClick={() => { setShowWhatsappModal(false); setWaqEditing(false); }} style={{ background: "none", border: "none", color: THEME.textMuted, cursor: "pointer" }}>
                  <X size={18} />
                </button>
              </div>

              {!waqEditing ? (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: THEME.textMain, marginBottom: 6 }}>
                    Result (you can edit this text before copying):
                  </div>
                  <textarea
                    rows={16}
                    value={waqOutput}
                    onChange={(e) => setWaqOutput(e.target.value)}
                    style={{ width: "100%", padding: 12, borderRadius: 10, border: `1px solid ${THEME.border}`, fontSize: 12, background: THEME.cardDeepBg, color: THEME.textMain, fontFamily: "monospace", boxSizing: "border-box", marginBottom: 10 }}
                  />

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={async () => {
                        const success = await copyToClipboard(waqOutput);
                        if (success) {
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }
                      }}
                      style={{
                        flex: 1,
                        padding: "10px",
                        borderRadius: 8,
                        background: COLORS.profit,
                        color: "#FFF",
                        fontWeight: 700,
                        fontSize: 13,
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      <Copy size={14} /> {copied ? "Copied to Clipboard!" : "Copy WhatsApp Text"}
                    </button>
                    <button
                      onClick={() => setWaqOutput(formattedQuotationText)}
                      style={{ padding: "10px 14px", borderRadius: 8, background: "transparent", color: THEME.textMain, border: `1px solid ${THEME.border}`, fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
                    >
                      <RotateCcw size={12} /> Refresh from quote
                    </button>
                    <button
                      onClick={() => { setShowWhatsappModal(false); setWaqEditing(false); }}
                      style={{ padding: "10px 16px", borderRadius: 8, background: THEME.cardDeepBg, color: THEME.textMain, border: `1px solid ${THEME.border}`, fontWeight: 700, cursor: "pointer" }}
                    >
                      Close
                    </button>
                  </div>
                  {canEditPresets && (
                    <button
                      onClick={() => { setWaqDraft(quoteTemplates.wq); setWaqEditing(true); }}
                      style={{ marginTop: 10, padding: "6px 12px", borderRadius: 8, background: "transparent", color: THEME.textMain, border: `1px dashed ${THEME.border}`, fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                    >
                      <Pencil size={12} /> Edit this template (shared with the whole team)
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: THEME.textMain, marginBottom: 4 }}>
                    Editing the WhatsApp Quotation template. Everyone sees the change.
                  </div>
                  <div style={{ fontSize: 11, color: THEME.textMuted, marginBottom: 6, lineHeight: 1.5 }}>
                    Placeholders filled automatically: {WQ_PLACEHOLDERS.join("  ")}
                  </div>
                  <textarea
                    rows={16}
                    value={waqDraft}
                    onChange={(e) => setWaqDraft(e.target.value)}
                    style={{ width: "100%", padding: 12, borderRadius: 10, border: `1px solid ${THEME.border}`, fontSize: 12, background: "#FFFFFF", color: "#132422", fontFamily: "monospace", boxSizing: "border-box" }}
                  />
                  <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                    <button
                      onClick={() => {
                        const template = waqDraft;
                        setQuoteTemplates((prev) => ({ ...prev, wq: template }));
                        logUserActivity("Edited shared wq template", currentQuote?.id);
                        setWaqEditing(false);
                      }}
                      style={{ padding: "8px 16px", borderRadius: 8, background: COLORS.coral, color: "#FFF", border: "none", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                    >
                      Save template
                    </button>
                    <button
                      onClick={() => setWaqDraft(DEFAULT_QUOTE_TEMPLATES.wq)}
                      style={{ padding: "8px 16px", borderRadius: 8, background: "transparent", color: THEME.textMain, border: `1px solid ${THEME.border}`, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                    >
                      Restore default
                    </button>
                    <button
                      onClick={() => setWaqEditing(false)}
                      style={{ padding: "8px 16px", borderRadius: 8, background: "transparent", color: THEME.textMuted, border: `1px solid ${THEME.border}`, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}