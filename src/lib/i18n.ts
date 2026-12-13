export type SupportedLang = "en" | "hi" | "dg";

export const LANGUAGES: { code: SupportedLang; label: string; native: string; status: string }[] = [
  { code: "en", label: "English", native: "English", status: "Full" },
  { code: "hi", label: "Hindi", native: "हिन्दी", status: "Full" },
  { code: "dg", label: "Dogri", native: "डोगरी (Foundation)", status: "Expanding" },
];

type Dict = {
  tagline: string;
  welcomeBack: string;
  dashboard: string;
  smartKhata: string;
  onlineStore: string;
  inventory: string;
  customers: string;
  jarvis: string;
  promotions: string;
  growBusiness: string;
  festivals: string;
  trialLab: string;
  community: string;
  analytics: string;
  reports: string;
  healthScore: string;
  simulator: string;
  invoices: string;
  loyalty: string;
  competitors: string;
  exampleBusiness: string;
  academy: string;
  settings: string;
  businessOwner: string;
  businessAccount: string;
  upgradePro: string;
  totalRevenue: string;
  totalExpenses: string;
  netProfit: string;
  pendingPayments: string;
  totalOrders: string;
  totalCustomers: string;
  lowStockAlerts: string;
  searchPlaceholder: string;
  logout: string;
};

const DICTIONARIES: Record<SupportedLang, Dict> = {
  en: {
    tagline: "One Platform. Every Business. Endless Possibilities.",
    welcomeBack: "Welcome back to NEXBIZ",
    dashboard: "Dashboard",
    smartKhata: "Smart Khata",
    onlineStore: "My Online Store",
    inventory: "Inventory & Stock",
    customers: "Customer Insights",
    jarvis: "AI Business Assistant",
    promotions: "Ads & Promotions",
    growBusiness: "Grow My Business",
    festivals: "Festival Planner",
    trialLab: "Product Trial Lab",
    community: "Community",
    analytics: "Report Analysis",
    reports: "Exportable Reports",
    healthScore: "Business Health Score",
    simulator: "What-If Simulator",
    invoices: "Smart Invoice Generator",
    loyalty: "Customer Loyalty System",
    competitors: "Competitor Insights",
    exampleBusiness: "Explore Example Business",
    academy: "Business Learning Academy",
    settings: "Settings",
    businessOwner: "Business Owner",
    businessAccount: "My Business Account",
    upgradePro: "Upgrade to Pro",
    totalRevenue: "Total Revenue",
    totalExpenses: "Total Expenses",
    netProfit: "Net Profit",
    pendingPayments: "Pending Payments",
    totalOrders: "Total Orders",
    totalCustomers: "Total Customers",
    lowStockAlerts: "Low-Stock Alerts",
    searchPlaceholder: "Search modules, ledgers, or ask Jarvis...",
    logout: "Sign Out",
  },
  hi: {
    tagline: "एक प्लेटफॉर्म। हर व्यापार। अनंत संभावनाएं।",
    welcomeBack: "NEXBIZ में आपका पुनः स्वागत है",
    dashboard: "डैशबोर्ड",
    smartKhata: "स्मार्ट खाता",
    onlineStore: "मेरा ऑनलाइन स्टोर",
    inventory: "इन्वेंटरी और स्टॉक",
    customers: "ग्राहक इनसाइट्स",
    jarvis: "AI बिज़नेस असिस्टेंट",
    promotions: "विज्ञापन और प्रचार",
    growBusiness: "व्यापार बढ़ाएं",
    festivals: "त्योहार प्लानर",
    trialLab: "प्रोडक्ट ट्रायल लैब",
    community: "समुदाय",
    analytics: "रिपोर्ट विश्लेषण",
    reports: "निर्यात योग्य रिपोर्ट",
    healthScore: "व्यापार हेल्थ स्कोर",
    simulator: "व्हॉट-इफ सिमुलेटर",
    invoices: "स्मार्ट इनवॉइस जेनरेटर",
    loyalty: "ग्राहक लॉयल्टी सिस्टम",
    competitors: "प्रतिस्पर्धी बाज़ार अंतर्दृष्टि",
    exampleBusiness: "उदाहरण व्यापार देखें",
    academy: "बिज़नेस लर्निंग अकादमी",
    settings: "सेटिंग्स",
    businessOwner: "व्यापार स्वामी",
    businessAccount: "मेरा व्यापार खाता",
    upgradePro: "प्रो में अपग्रेड करें",
    totalRevenue: "कुल आय",
    totalExpenses: "कुल खर्च",
    netProfit: "शुद्ध लाभ",
    pendingPayments: "बकाया भुगतान",
    totalOrders: "कुल ऑर्डर",
    totalCustomers: "कुल ग्राहक",
    lowStockAlerts: "कम स्टॉक अलर्ट",
    searchPlaceholder: "मॉड्यूल खोजें या जार्विस से पूछें...",
    logout: "लॉग आउट",
  },
  dg: {
    tagline: "इक्क मंच। हर कारोबार। बेअंत संभावनावां।",
    welcomeBack: "NEXBIZ च तुंदा स्वागत ऐ",
    dashboard: "डैशबोर्ड",
    smartKhata: "स्मार्ट खाता",
    onlineStore: "मेरा ऑनलाइन स्टोर",
    inventory: "स्टॉक ते माल",
    customers: "ग्राहक जानकारी",
    jarvis: "AI कारोबार सहायक",
    promotions: "प्रचार ते इश्तेहार",
    growBusiness: "कारोबार बधाओ",
    festivals: "त्योहार योजना",
    trialLab: "प्रोडक्ट ट्रायल लैब",
    community: "कारोबारी भाईचारा",
    analytics: "रिपोर्ट विश्लेषण",
    reports: "रिपोर्ट डाउनलोड",
    healthScore: "कारोबार सेहत स्कोर",
    simulator: "अनुमान सिमुलेटर",
    invoices: "स्मार्ट बिल ते रसीद",
    loyalty: "ग्राहक इनाम प्रणाली",
    competitors: "बाज़ार तुलना",
    exampleBusiness: "उदाहरण कारोबार दिक्खो",
    academy: "कारोबार सिखलाई अकादमी",
    settings: "सेटिंगां",
    businessOwner: "कारोबार मालिक",
    businessAccount: "मेरा कारोबार खाता",
    upgradePro: "प्रो प्लान लैओ",
    totalRevenue: "कुल कमाई",
    totalExpenses: "कुल खर्चा",
    netProfit: "खालिस मुनाफा",
    pendingPayments: "बकाया रकम",
    totalOrders: "कुल आर्डर",
    totalCustomers: "कुल ग्राहक",
    lowStockAlerts: "घट्ट स्टॉक चेतावनी",
    searchPlaceholder: "खोजो जां जार्विस गी पुच्छो...",
    logout: "बाहर निकलो",
  },
};

export function getDict(lang?: string | null): Dict {
  if (lang === "hi") return DICTIONARIES.hi;
  if (lang === "dg") return DICTIONARIES.dg;
  return DICTIONARIES.en;
}
