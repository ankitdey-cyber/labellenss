import type { Language, ProductCategory, ConcernLevel, AlertSeverity } from "../types";

export interface TranslationStrings {
  appName: string;
  tagline: string;
  nav: {
    scan: string;
    nutrition: string;
    history: string;
    compare: string;
    profile: string;
  };
  categories: Record<ProductCategory, string>;
  concerns: Record<ConcernLevel, string>;
  severities: Record<AlertSeverity, string>;
  scan: {
    badge: string;
    heroSubtitle: string;
    viewfinderHint: string;
    liveReady: string;
    photoReady: string;
    analysingTitle: string;
    analysingSubtitle: string;
    useCamera: string;
    uploadImage: string;
    analyseLabel: string;
    changePhoto: string;
    allergenRadarActive: string;
    allergenRadarEmpty: string;
    alertsSetFor: string;
    recentScans: string;
    seeAll: string;
    errorTitle: string;
    retry: string;
    imageReadError: string;
  };
  report: {
    headerTitle: string;
    back: string;
    delete: string;
    confirmDelete: string;
    cancel: string;
    yourAlerts: string;
    exactMatchLabel: string;
    exactMatchFoundIn: string;
    aiFlaggedBadge: string;
    noAlertsFound: string;
    noAlertsSub: string;
    fromTheLabel: string;
    fromTheLabelSub: string;
    servingSize: string;
    nutritionFacts: string;
    moreNutrition: string;
    nutrientCol: string;
    amountCol: string;
    ingredientsLabel: string;
    byDescendingWeight: string;
    allergensLabel: string;
    warningsLabel: string;
    manufacturerLabel: string;
    notVisible: string;
    aiExplanation: string;
    aiExplanationSub: string;
    whatItDoes: string;
    nutritionNotes: string;
    readabilityTitle: string;
    disclaimer: string;
  };
  history: {
    title: string;
    subtitle: string;
    savedLocally: string;
    searchPlaceholder: string;
    filterAll: string;
    filterFood: string;
    filterCosmetic: string;
    filterOther: string;
    filterAlerts: string;
    alertCount: (n: number) => string;
    noMatchesSearch: string;
    clearFilters: string;
    emptyTitle: string;
    emptySubtitle: string;
    startScanning: string;
  };
  compare: {
    badge: string;
    title: string;
    subtitle: string;
    swap: string;
    swappedToast: string;
    productA: string;
    productB: string;
    needMoreTitle: string;
    needMoreSubtitle: string;
    scanNow: string;
    nutritionTitle: string;
    nutritionSub: string;
    metricsCount: (n: number) => string;
    nutrientCol: string;
    boldHigherNote: string;
    noNutritionData: string;
    ingredientBreakdown: string;
    ingredientBreakdownSub: string;
    commonIngredients: string;
    onlyIn: (name: string) => string;
    matchedCount: (n: number) => string;
    uniqueCount: (n: number) => string;
    noneFound: string;
    askAiButton: string;
    comparingAi: string;
    aiInsightsTitle: string;
    aiInsightsSub: string;
    aiErrorTitle: string;
    retry: string;
  };
  profile: {
    title: string;
    subtitle: string;
    languageTitle: string;
    languageHint: string;
    avoidTitle: string;
    avoidSubtitle: string;
    avoidPlaceholder: string;
    addBtn: string;
    activeWatchList: string;
    activeCount: (n: number) => string;
    noAvoidItems: string;
    quickSuggestions: string;
    notesTitle: string;
    notesSubtitle: string;
    notesPlaceholder: string;
    savedAuto: string;
    saving: string;
    disclaimerTitle: string;
    disclaimerBody: string;
  };
}

export const SUGGESTION_INGREDIENTS = [
  "peanut",
  "gluten",
  "milk",
  "egg",
  "soy",
  "palm oil",
  "fragrance",
  "paraben",
  "alcohol",
  "sulphate",
];

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  en: {
    appName: "LabelLens",
    tagline: "Understand what you buy",
    nav: {
      scan: "Scan",
      nutrition: "Nutrition",
      history: "History",
      compare: "Compare",
      profile: "Profile",
    },
    categories: {
      food: "Food",
      cosmetic: "Cosmetic",
      other: "Other",
    },
    concerns: {
      none: "OK",
      low: "Low",
      medium: "Moderate",
      high: "High",
    },
    severities: {
      low: "Low",
      medium: "Moderate",
      high: "High",
    },
    scan: {
      badge: "AI Label Scanner",
      heroSubtitle:
        "Spot allergens, decode confusing ingredients, and read nutrition labels in plain language.",
      viewfinderHint: "Frame ingredients or nutrition facts clearly within the brackets",
      liveReady: "Ready to scan",
      photoReady: "Preview ready",
      analysingTitle: "Analysing label…",
      analysingSubtitle: "Reading printed text and preparing simple explanations",
      useCamera: "Use camera",
      uploadImage: "Upload image",
      analyseLabel: "Analyse label",
      changePhoto: "Clear photo",
      allergenRadarActive: "Allergen Radar Active",
      allergenRadarEmpty: "Set up your Avoid List",
      alertsSetFor: "Alerts set for",
      recentScans: "Recent Scans",
      seeAll: "See all",
      errorTitle: "Could not analyse label",
      retry: "Try again",
      imageReadError: "Could not read that image file. Please choose another photo.",
    },
    report: {
      headerTitle: "Label Report",
      back: "Back",
      delete: "Delete",
      confirmDelete: "Delete this scan?",
      cancel: "Cancel",
      yourAlerts: "Your alerts",
      exactMatchLabel: "Matches your avoid list",
      exactMatchFoundIn: "Found in label text",
      aiFlaggedBadge: "AI flagged",
      noAlertsFound: "Nothing from your avoid list was found.",
      noAlertsSub: "No exact label matches or AI-flagged synonyms detected.",
      fromTheLabel: "From the label",
      fromTheLabelSub: "Text extracted exactly as printed",
      servingSize: "Serving size",
      nutritionFacts: "Nutrition facts",
      moreNutrition: "Additional nutrition values",
      nutrientCol: "Nutrient",
      amountCol: "Amount",
      ingredientsLabel: "Ingredients",
      byDescendingWeight: "As printed on label",
      allergensLabel: "Allergens",
      warningsLabel: "Warnings",
      manufacturerLabel: "Manufacturer",
      notVisible: "Not visible on label",
      aiExplanation: "✦ AI explanation",
      aiExplanationSub: "Generated by Gemini — may contain mistakes",
      whatItDoes: "What it does",
      nutritionNotes: "Nutrition notes",
      readabilityTitle: "Label readability",
      disclaimer:
        "Not medical advice — always double-check the physical package and consult a doctor for severe allergies.",
    },
    history: {
      title: "History",
      subtitle: "Your saved food & cosmetic label scans",
      savedLocally: "Saved on device",
      searchPlaceholder: "Search products, brands, or ingredients…",
      filterAll: "All",
      filterFood: "Food",
      filterCosmetic: "Cosmetics",
      filterOther: "Other",
      filterAlerts: "Alerts",
      alertCount: (n) => (n === 1 ? "1 alert" : `${n} alerts`),
      noMatchesSearch: "No scans match your current filter.",
      clearFilters: "Clear filters",
      emptyTitle: "No scans yet. Scan your first product!",
      emptySubtitle:
        "Take a photo of any food or cosmetic label to get an instant, plain-language breakdown.",
      startScanning: "Start Scanning",
    },
    compare: {
      badge: "Dual Lens",
      title: "Compare",
      subtitle: "Side-by-side nutrition & ingredient analysis",
      swap: "Swap",
      swappedToast: "Products swapped",
      productA: "Product A",
      productB: "Product B",
      needMoreTitle: "Scan at least 2 products to compare",
      needMoreSubtitle:
        "Once you have two or more saved scans in your history, you can compare nutrition numbers, ingredients, and ask Gemini for key differences.",
      scanNow: "Scan a product",
      nutritionTitle: "Nutrition Values",
      nutritionSub: "Matched side-by-side from both labels",
      metricsCount: (n) => `${n} metrics`,
      nutrientCol: "Nutrient",
      boldHigherNote: "Bold values indicate the higher amount",
      noNutritionData: "No comparable nutrition rows were found on these labels.",
      ingredientBreakdown: "Ingredient Breakdown",
      ingredientBreakdownSub: "Shared & unique ingredients computed from labels",
      commonIngredients: "Common Ingredients",
      onlyIn: (name) => `Only in ${name}`,
      matchedCount: (n) => `${n} shared`,
      uniqueCount: (n) => `${n} unique`,
      noneFound: "None",
      askAiButton: "✦ Ask AI to compare",
      comparingAi: "Asking Gemini to compare…",
      aiInsightsTitle: "Gemini Comparison",
      aiInsightsSub: "Generated by Gemini — may contain mistakes",
      aiErrorTitle: "Comparison failed",
      retry: "Try again",
    },
    profile: {
      title: "Profile Settings",
      subtitle: "Personalize your language, avoid list & AI notes",
      languageTitle: "Explanation language",
      languageHint:
        "App labels and Gemini explanations will immediately switch to this language.",
      avoidTitle: "Ingredients I want to avoid",
      avoidSubtitle:
        "Instant alerts will trigger whenever these or their synonyms appear on a label.",
      avoidPlaceholder: "e.g. peanut, gluten, milk",
      addBtn: "Add",
      activeWatchList: "Active watch list",
      activeCount: (n) => `${n} active`,
      noAvoidItems: "No items added yet. Tap a suggestion below or type your own.",
      quickSuggestions: "Quick suggestions:",
      notesTitle: "Other notes for the AI",
      notesSubtitle:
        "Add dietary goals, skin sensitivities, or preferences to help Gemini personalize alerts.",
      notesPlaceholder:
        "e.g. Sensitive acne-prone skin, watching sugar intake, vegetarian.",
      savedAuto: "Saved automatically",
      saving: "Saving…",
      disclaimerTitle: "Not medical advice",
      disclaimerBody:
        "Always consult qualified healthcare providers or dermatologists for severe allergies or medical conditions.",
    },
  },

  bn: {
    appName: "LabelLens",
    tagline: "আপনি যা কিনছেন তা বুঝুন",
    nav: {
      scan: "স্ক্যান",
      nutrition: "পুষ্টি",
      history: "ইতিহাস",
      compare: "তুলনা",
      profile: "প্রোফাইল",
    },
    categories: {
      food: "খাবার",
      cosmetic: "প্রসাধনী",
      other: "অন্যান্য",
    },
    concerns: {
      none: "ঠিক আছে",
      low: "কম",
      medium: "মাঝারি",
      high: "বেশি",
    },
    severities: {
      low: "কম",
      medium: "মাঝারি",
      high: "বেশি",
    },
    scan: {
      badge: "AI লেবেল স্ক্যানার",
      heroSubtitle:
        "সহজ ভাষায় খাবারের ও প্রসাধনীর উপাদান, পুষ্টিগুণ এবং অ্যালার্জেন চিনে নিন।",
      viewfinderHint: "ব্র্যাকেটের ভেতর উপাদান বা পুষ্টি তালিকার স্পষ্ট ছবি তুলুন",
      liveReady: "স্ক্যানের জন্য প্রস্তুত",
      photoReady: "ছবি প্রস্তুত",
      analysingTitle: "লেবেল বিশ্লেষণ হচ্ছে…",
      analysingSubtitle: "ছাপা লেখা পড়া হচ্ছে এবং সহজ ব্যাখ্যা তৈরি হচ্ছে",
      useCamera: "ক্যামেরা ব্যবহার করুন",
      uploadImage: "ছবি আপলোড করুন",
      analyseLabel: "লেবেল বিশ্লেষণ করুন",
      changePhoto: "ছবি সরান",
      allergenRadarActive: "অ্যালার্জেন সতর্কতা চালু",
      allergenRadarEmpty: "এড়িয়ে চলার তালিকা তৈরি করুন",
      alertsSetFor: "সতর্কতা সেট করা আছে",
      recentScans: "সাম্প্রতিক স্ক্যান",
      seeAll: "সব দেখুন",
      errorTitle: "লেবেল বিশ্লেষণ করা যায়নি",
      retry: "আবার চেষ্টা করুন",
      imageReadError: "ছবিটি পড়া যায়নি। অনুগ্রহ করে অন্য একটি ছবি বেছে নিন।",
    },
    report: {
      headerTitle: "লেবেল রিপোর্ট",
      back: "ফিরে যান",
      delete: "মুছুন",
      confirmDelete: "এই স্ক্যানটি মুছবেন?",
      cancel: "বাতিল",
      yourAlerts: "আপনার সতর্কতা",
      exactMatchLabel: "আপনার এড়িয়ে চলার তালিকার সাথে মিলেছে",
      exactMatchFoundIn: "লেবেলের লেখায় পাওয়া গেছে",
      aiFlaggedBadge: "AI চিহ্নিত",
      noAlertsFound: "আপনার এড়িয়ে চলার তালিকার কিছু পাওয়া যায়নি।",
      noAlertsSub: "সরাসরি কোনো মিল বা AI-চিহ্নিত উপাদান পাওয়া যায়নি।",
      fromTheLabel: "লেবেল থেকে প্রাপ্ত",
      fromTheLabelSub: "প্যাকেটে যেমন ছাপা আছে ঠিক তেমনই",
      servingSize: "পরিবেশনের পরিমাণ",
      nutritionFacts: "পুষ্টি তথ্য",
      moreNutrition: "অতিরিক্ত পুষ্টি তথ্য",
      nutrientCol: "পুষ্টি উপাদান",
      amountCol: "পরিমাণ",
      ingredientsLabel: "উপাদানসমূহ",
      byDescendingWeight: "লেবেলে যেভাবে লেখা আছে",
      allergensLabel: "অ্যালার্জেন",
      warningsLabel: "সতর্কবার্তা",
      manufacturerLabel: "প্রস্তুতকারক",
      notVisible: "লেবেলে দৃশ্যমান নয়",
      aiExplanation: "✦ AI ব্যাখ্যা",
      aiExplanationSub: "Gemini দ্বারা তৈরি — ভুল থাকতে পারে",
      whatItDoes: "এটি কী কাজ করে",
      nutritionNotes: "পুষ্টি সংক্রান্ত নোট",
      readabilityTitle: "লেবেলের স্পষ্টতা",
      disclaimer:
        "এটি চিকিৎসা পরামর্শ নয় — গুরুতর অ্যালার্জির ক্ষেত্রে সর্বদা প্যাকেট যাচাই করুন এবং চিকিৎসকের পরামর্শ নিন।",
    },
    history: {
      title: "ইতিহাস",
      subtitle: "আপনার সংরক্ষিত খাবার ও প্রসাধনীর স্ক্যান",
      savedLocally: "ডিভাইসে সংরক্ষিত",
      searchPlaceholder: "পণ্য, ব্র্যান্ড বা উপাদান খুঁজুন…",
      filterAll: "সব",
      filterFood: "খাবার",
      filterCosmetic: "প্রসাধনী",
      filterOther: "অন্যান্য",
      filterAlerts: "সতর্কতা",
      alertCount: (n) => `${n}টি সতর্কতা`,
      noMatchesSearch: "এই ফিল্টারে কোনো স্ক্যান পাওয়া যায়নি।",
      clearFilters: "ফিল্টার মুছুন",
      emptyTitle: "এখনো কোনো স্ক্যান নেই। প্রথম পণ্যটি স্ক্যান করুন!",
      emptySubtitle:
        "যেকোনো খাবার বা প্রসাধনীর লেবেলের ছবি তুলে সহজ ভাষায় বিস্তারিত জানুন।",
      startScanning: "স্ক্যান শুরু করুন",
    },
    compare: {
      badge: "ডুয়াল লেন্স",
      title: "তুলনা",
      subtitle: "পাশাপাশি পুষ্টিগুণ ও উপাদানের বিশ্লেষণ",
      swap: "বদলান",
      swappedToast: "পণ্য দুটি অদলবদল করা হয়েছে",
      productA: "পণ্য A",
      productB: "পণ্য B",
      needMoreTitle: "তুলনা করতে কমপক্ষে ২টি পণ্য স্ক্যান করুন",
      needMoreSubtitle:
        "ইতিহাসে দুটি বা তার বেশি স্ক্যান থাকলে আপনি পাশাপাশি পুষ্টিগুণ, উপাদান ও Gemini-এর তুলনা দেখতে পারবেন।",
      scanNow: "পণ্য স্ক্যান করুন",
      nutritionTitle: "পুষ্টিগুণ তুলনা",
      nutritionSub: "উভয় লেবেল থেকে পাশাপাশি মিলানো",
      metricsCount: (n) => `${n}টি মান`,
      nutrientCol: "পুষ্টি উপাদান",
      boldHigherNote: "গাঢ় সংখ্যাগুলো অপেক্ষাকৃত বেশি পরিমাণ নির্দেশ করে",
      noNutritionData: "এই দুটি লেবেলে তুলনাযোগ্য পুষ্টি তথ্য পাওয়া যায়নি।",
      ingredientBreakdown: "উপাদান বিভাজন",
      ingredientBreakdownSub: "সাধারণ ও আলাদা উপাদানসমূহ",
      commonIngredients: "সাধারণ উপাদান",
      onlyIn: (name) => `শুধুমাত্র ${name}-এ আছে`,
      matchedCount: (n) => `${n}টি মিলেছে`,
      uniqueCount: (n) => `${n}টি আলাদা`,
      noneFound: "কোনোটিই নয়",
      askAiButton: "✦ AI-কে তুলনা করতে বলুন",
      comparingAi: "Gemini তুলনা করছে…",
      aiInsightsTitle: "Gemini তুলনা",
      aiInsightsSub: "Gemini দ্বারা তৈরি — ভুল থাকতে পারে",
      aiErrorTitle: "তুলনা করা যায়নি",
      retry: "আবার চেষ্টা করুন",
    },
    profile: {
      title: "প্রোফাইল সেটিংস",
      subtitle: "ভাষা, এড়িয়ে চলার তালিকা ও AI নোট সেট করুন",
      languageTitle: "ব্যাখ্যার ভাষা",
      languageHint:
        "অ্যাপের সব লেখা এবং Gemini-এর ব্যাখ্যা এই ভাষায় দেখানো হবে।",
      avoidTitle: "যে উপাদানগুলো এড়িয়ে চলতে চাই",
      avoidSubtitle:
        "লেবেলে এই উপাদান বা এর সমার্থক কিছু থাকলে সাথে সাথে সতর্কতা দেখানো হবে।",
      avoidPlaceholder: "যেমন: peanut, gluten, milk",
      addBtn: "যোগ করুন",
      activeWatchList: "সক্রিয় তালিকা",
      activeCount: (n) => `${n}টি সক্রিয়`,
      noAvoidItems: "এখনো কিছু যোগ করা হয়নি। নিচের সাজেশন থেকে বেছে নিন বা লিখুন।",
      quickSuggestions: "দ্রুত সাজেশন:",
      notesTitle: "AI-এর জন্য অন্যান্য নোট",
      notesSubtitle:
        "খাদ্যাভ্যাস, ত্বকের সংবেদনশীলতা বা বিশেষ পছন্দ লিখুন যাতে Gemini আরও ভালো পরামর্শ দিতে পারে।",
      notesPlaceholder:
        "যেমন: আমার ত্বক সংবেদনশীল, চিনি কম খেতে চাই, নিরামিষাশী।",
      savedAuto: "স্বয়ংক্রিয়ভাবে সংরক্ষিত",
      saving: "সংরক্ষণ হচ্ছে…",
      disclaimerTitle: "চিকিৎসা পরামর্শ নয়",
      disclaimerBody:
        "গুরুতর অ্যালার্জি বা স্বাস্থ্য সমস্যার জন্য সর্বদা চিকিৎসক বা চর্মরোগ বিশেষজ্ঞের পরামর্শ নিন।",
    },
  },

  hi: {
    appName: "LabelLens",
    tagline: "समझें कि आप क्या खरीद रहे हैं",
    nav: {
      scan: "स्कैन",
      nutrition: "पोषण",
      history: "इतिहास",
      compare: "तुलना",
      profile: "प्रोफ़ाइल",
    },
    categories: {
      food: "खाद्य",
      cosmetic: "कॉस्मेटिक",
      other: "अन्य",
    },
    concerns: {
      none: "ठीक है",
      low: "कम",
      medium: "मध्यम",
      high: "अधिक",
    },
    severities: {
      low: "कम",
      medium: "मध्यम",
      high: "अधिक",
    },
    scan: {
      badge: "AI लेबल स्कैनर",
      heroSubtitle:
        "आसान भाषा में सामग्री, पोषण जानकारी और एलर्जेन को सेकंडों में समझें।",
      viewfinderHint: "ब्रैकेट के अंदर सामग्री या पोषण तालिका को साफ़ रखें",
      liveReady: "स्कैन के लिए तैयार",
      photoReady: "प्रीव्यू तैयार है",
      analysingTitle: "लेबल का विश्लेषण हो रहा है…",
      analysingSubtitle: "छपा हुआ टेक्स्ट पढ़ा जा रहा है और सरल व्याख्या बन रही है",
      useCamera: "कैमरा उपयोग करें",
      uploadImage: "छवि अपलोड करें",
      analyseLabel: "लेबल विश्लेषण करें",
      changePhoto: "फोटो हटाएँ",
      allergenRadarActive: "एलर्जेन रडार सक्रिय",
      allergenRadarEmpty: "बचाव सूची सेट करें",
      alertsSetFor: "अलर्ट सेट हैं",
      recentScans: "हाल के स्कैन",
      seeAll: "सभी देखें",
      errorTitle: "लेबल विश्लेषण नहीं हो सका",
      retry: "फिर से प्रयास करें",
      imageReadError: "यह छवि पढ़ी नहीं जा सकी। कृपया कोई दूसरी फोटो चुनें।",
    },
    report: {
      headerTitle: "लेबल रिपोर्ट",
      back: "वापस",
      delete: "हटाएँ",
      confirmDelete: "इस स्कैन को हटाएँ?",
      cancel: "रद्द करें",
      yourAlerts: "आपके अलर्ट",
      exactMatchLabel: "आपकी बचाव सूची से मेल खाता है",
      exactMatchFoundIn: "लेबल के टेक्स्ट में मिला",
      aiFlaggedBadge: "AI द्वारा चिह्नित",
      noAlertsFound: "आपकी बचाव सूची से कुछ भी नहीं मिला।",
      noAlertsSub: "कोई सीधा मिलान या AI द्वारा चिह्नित समानार्थी नहीं मिला।",
      fromTheLabel: "लेबल से प्राप्त",
      fromTheLabelSub: "बिल्कुल वैसे ही जैसे पैकेट पर छपा है",
      servingSize: "सर्विंग साइज़",
      nutritionFacts: "पोषण जानकारी",
      moreNutrition: "अतिरिक्त पोषण मान",
      nutrientCol: "पोषक तत्व",
      amountCol: "मात्रा",
      ingredientsLabel: "सामग्री",
      byDescendingWeight: "लेबल पर छपे क्रम में",
      allergensLabel: "एलर्जेन",
      warningsLabel: "चेतावनियाँ",
      manufacturerLabel: "निर्माता",
      notVisible: "लेबल पर दिखाई नहीं दे रहा",
      aiExplanation: "✦ AI व्याख्या",
      aiExplanationSub: "Gemini द्वारा जनित — गलतियाँ हो सकती हैं",
      whatItDoes: "यह क्या करता है",
      nutritionNotes: "पोषण नोट्स",
      readabilityTitle: "लेबल की स्पष्टता",
      disclaimer:
        "यह चिकित्सीय सलाह नहीं है — गंभीर एलर्जी के लिए हमेशा पैकेट जांचें और डॉक्टर से परामर्श लें।",
    },
    history: {
      title: "इतिहास",
      subtitle: "आपके सहेजे गए खाद्य और कॉस्मेटिक स्कैन",
      savedLocally: "डिवाइस पर सहेजा गया",
      searchPlaceholder: "उत्पाद, ब्रांड या सामग्री खोजें…",
      filterAll: "सभी",
      filterFood: "खाद्य",
      filterCosmetic: "कॉस्मेटिक",
      filterOther: "अन्य",
      filterAlerts: "अलर्ट",
      alertCount: (n) => `${n} अलर्ट`,
      noMatchesSearch: "इस फ़िल्टर से कोई स्कैन मेल नहीं खाता।",
      clearFilters: "फ़िल्टर साफ़ करें",
      emptyTitle: "अभी कोई स्कैन नहीं। अपना पहला उत्पाद स्कैन करें!",
      emptySubtitle:
        "सरल भाषा में विश्लेषण पाने के लिए किसी भी खाद्य या कॉस्मेटिक लेबल की फोटो लें।",
      startScanning: "स्कैन शुरू करें",
    },
    compare: {
      badge: "ड्यूल लेंस",
      title: "तुलना",
      subtitle: "साथ-साथ पोषण और सामग्री का विश्लेषण",
      swap: "बदलें",
      swappedToast: "उत्पाद आपस में बदले गए",
      productA: "उत्पाद A",
      productB: "उत्पाद B",
      needMoreTitle: "तुलना के लिए कम से कम 2 उत्पाद स्कैन करें",
      needMoreSubtitle:
        "इतिहास में दो या अधिक स्कैन होने पर आप पोषण, सामग्री की तुलना कर सकते हैं और Gemini से अंतर पूछ सकते हैं।",
      scanNow: "उत्पाद स्कैन करें",
      nutritionTitle: "पोषण मान",
      nutritionSub: "दोनों लेबल से साथ-साथ मिलान",
      metricsCount: (n) => `${n} मान`,
      nutrientCol: "पोषक तत्व",
      boldHigherNote: "बोल्ड मान अधिक मात्रा दर्शाते हैं",
      noNutritionData: "इन लेबलों पर तुलना योग्य पोषण पंक्तियाँ नहीं मिलीं।",
      ingredientBreakdown: "सामग्री विभाजन",
      ingredientBreakdownSub: "समान और अलग सामग्री",
      commonIngredients: "साझा सामग्री",
      onlyIn: (name) => `केवल ${name} में`,
      matchedCount: (n) => `${n} साझा`,
      uniqueCount: (n) => `${n} अलग`,
      noneFound: "कोई नहीं",
      askAiButton: "✦ AI से तुलना करने के लिए कहें",
      comparingAi: "Gemini तुलना कर रहा है…",
      aiInsightsTitle: "Gemini तुलना",
      aiInsightsSub: "Gemini द्वारा जनित — गलतियाँ हो सकती हैं",
      aiErrorTitle: "तुलना विफल रही",
      retry: "फिर से प्रयास करें",
    },
    profile: {
      title: "प्रोफ़ाइल सेटिंग्स",
      subtitle: "भाषा, बचाव सूची और AI नोट्स कस्टमाइज़ करें",
      languageTitle: "व्याख्या की भाषा",
      languageHint:
        "ऐप के सभी लेबल और Gemini की व्याख्या इस भाषा में दिखाई देगी।",
      avoidTitle: "जिन सामग्रियों से मैं बचना चाहता हूँ",
      avoidSubtitle:
        "लेबल पर ये या इनके समानार्थी मिलने पर तुरंत अलर्ट दिखाया जाएगा।",
      avoidPlaceholder: "जैसे: peanut, gluten, milk",
      addBtn: "जोड़ें",
      activeWatchList: "सक्रिय सूची",
      activeCount: (n) => `${n} सक्रिय`,
      noAvoidItems: "अभी कोई सामग्री नहीं जोड़ी गई है। नीचे सुझाव चुनें या लिखें।",
      quickSuggestions: "त्वरित सुझाव:",
      notesTitle: "AI के लिए अन्य नोट्स",
      notesSubtitle:
        "आहार लक्ष्य, त्वचा की संवेदनशीलता या प्राथमिकताएँ जोड़ें ताकि Gemini बेहतर सुझाव दे सके।",
      notesPlaceholder:
        "जैसे: मेरी त्वचा संवेदनशील है, चीनी कम लेना चाहता हूँ, शाकाहारी हूँ।",
      savedAuto: "अपने आप सहेजा गया",
      saving: "सहेजा जा रहा है…",
      disclaimerTitle: "चिकित्सीय सलाह नहीं",
      disclaimerBody:
        "गंभीर एलर्जी या स्वास्थ्य समस्या के लिए हमेशा योग्य डॉक्टर या त्वचा विशेषज्ञ से सलाह लें।",
    },
  },
};
