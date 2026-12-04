import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export type ThemeMode = 'light' | 'dark';
export type LanguageCode = 'en' | 'bn';

const THEME_STORAGE_KEY = 'petscare_theme';
const LANG_STORAGE_KEY = 'petscare_lang';

const TRANSLATIONS = {
  en: {
    brand: 'Pets Care Hospital',
    navEmergency: 'Emergency',
    navEmergencyRescue: 'Emergency Rescue',
    navTrack: 'Track',
    navLiveTracking: 'Live Tracking',
    navTriage: 'AI Triage',
    navShop: 'Shop',
    navAdoption: 'Adoption',
    navDonate: 'Donate',
    navAppointments: 'Appointments',
    tabHome: 'Home',
    tabTriage: 'Triage',
    tabBooking: 'Booking',
    tabShop: 'Pet Shop',
    tabPortal: 'Portal',
    menuMore: 'More options',
    signIn: 'Sign In',
    signInRegister: 'Sign In / Register',
    signOut: 'Sign Out',
    myPortal: 'My Portal',
    doctorPortal: 'Doctor Portal',
    rescuePortal: 'Rescue Portal',
    adminPortal: 'Admin Portal',
    staffPortal: 'Staff Portal',
    openPortal: 'Open Portal',
    modeDark: 'Dark',
    modeBright: 'Bright',
    langSwitchLabel: 'বাংলা',
    footerDesc:
      '24/7 emergency animal rescue, veterinary treatment, AI triage guidance, pharmacy supplies, and shelter adoption across Bangladesh.',
    footerServices: 'Care Services',
    footerPortals: 'Role Portals',
    footerEmergency: '24/7 Emergency Rescue',
    footerTriage: 'AI Veterinary Triage',
    footerTrack: 'Track Rescue Status',
    footerAppointments: 'Book Vet Appointment',
    footerShop: 'Pet Shop & Pharmacy',
    footerAdoption: 'Adoption Center',
    footerDonate: 'Support Rescue Fund',
    footerCustomerPortal: 'Customer Portal',
    footerDoctorDesk: 'Veterinary Doctor Desk',
    footerRescueUnit: 'Rescue Dispatch Unit',
    footerHospitalAdmin: 'Hospital Administration',
    footerHotline: 'Hotline: +880 1700-000-000',
    footerRights: 'All rights reserved.',
    footerDistricts: 'Dhaka · Khulna · Rajshahi · Pabna · Satkhira',

    // Home
    heroKicker: '24/7 Veterinary & Rescue Operations · Bangladesh',
    heroTitle: 'Immediate rescue and clinical care when an animal cannot wait.',
    heroSubtitle:
      'Dispatch a local rescue unit in minutes, run AI symptom triage before transport, track treatment progress in real time, or adopt recovered companions.',
    heroCtaEmergency: 'Request Emergency Rescue',
    heroCtaTriage: 'Run AI Triage',
    heroStatDistrictsValue: '5',
    heroStatDistricts: 'Active rescue districts',
    heroStatDispatchValue: '24/7',
    heroStatDispatch: 'Emergency dispatch desk',
    heroStatTrackingValue: '5-Stage',
    heroStatTracking: 'Live case status tracking',
    capKicker: 'Hospital Capabilities',
    capHeading: 'One connected workflow from street rescue to recovery and adoption.',
    cap1Title: 'Geo-Matched Emergency Rescue & Live Case Tracking',
    cap1Desc:
      'Submit a photo, district, and exact landmark. The dispatch engine assigns the nearest active field team and pairs the case with a species-matched veterinarian. Track every handoff from pickup to discharge using your case ID.',
    cap1Link1: 'Submit Emergency Case',
    cap1Link2: 'Track Existing Case',
    cap2Title: 'AI Veterinary Triage & Clinic Bookings',
    cap2Desc:
      'Describe symptoms or upload a clear photo to get structured urgency grading, stabilization steps, and one-click emergency handoff—or book a routine vet visit.',
    cap2Link1: 'Start Triage',
    cap2Link2: 'Book Appointment',
    cap3Title: 'Veterinary Pharmacy & Pet Shop',
    cap3Desc:
      'Order clinician-reviewed nutrition, wound sprays, supplements, and daily essentials with Cash on Delivery or SSLCommerz checkout.',
    cap3Link: 'Browse Products',
    cap4Title: 'Shelter Adoption & Transparent Rescue Funding',
    cap4Desc:
      'Once hospitalized strays recover and complete vaccination, they enter our Adoption Center. Every public donation directly funds emergency trauma medicine, vaccines, and shelter food.',
    cap4Link1: 'Meet Adoptable Pets',
    cap4Link2: 'Contribute to Rescue Fund',
    coordKicker: 'Clinical Coordination',
    coordTitle:
      'Dedicated role portals for doctors, field rescuers, customers, and administrators.',
    coordDesc:
      'Every rescue mission, medical prescription, order approval, and adoption decision is synchronized in one operational platform so nothing falls through the cracks during critical hours.',
    coordPoint1: 'Role-based access controls for Admin, Doctor, Rescue, and Customer portals.',
    coordPoint2: 'Direct rescue phone and matched doctor specialty shown immediately on dispatch.',
    coordCta: 'Sign In to Role Portal',

    // Auth
    authTabSignIn: 'Sign In',
    authTabRegister: 'Register Customer',
    authTabAdminSetup: 'First-Run Admin Setup',
    authGoogle: 'Continue with Google',
    authOrCredentials: 'Or sign in with hospital credentials',
    authPortalRole: 'Portal Role',
    authUsername: 'Username or Email',
    authPassword: 'Password',
    authSigningIn: 'Signing in...',
    authQuickDemo: 'Quick Demo Portal Access',
    authQuickDemoSub: 'Select a pre-seeded account to preview each role portal:',
    authFill: 'Fill',

    // Emergency
    emgKicker: '24/7 Rapid Dispatch',
    emgTitle: 'Emergency Animal Rescue Request',
    emgSubtitle:
      'Submit incident details to dispatch the nearest active rescue team and alert a matched veterinarian immediately.',
    emgTriageCta: 'Need First-Aid Guidance? Use AI Triage',
    emgSubmitBtn: 'Dispatch Emergency Rescue',
    emgSubmitting: 'Dispatching Rescue Unit...',
    emgHotline: 'Emergency Hotline',
    emgNextTitle: 'What Happens Next',

    // Track
    trkKicker: 'Real-Time Case Tracker',
    trkTitle: 'Track Emergency Rescue & Treatment',
    trkSubtitle:
      'Look up live dispatch and treatment milestones by Application ID (e.g., #1, #2, #4) or by your full name and phone number.',
    trkBtn: 'Check Status',
    trkChecking: 'Checking...',

    // Triage
    trgKicker: 'Clinical Decision Support',
    trgTitle: 'AI Veterinary Triage Assistant',
    trgSubtitle:
      'Assess symptom urgency, get safe pre-transport stabilization steps, and hand off directly to our 24/7 emergency rescue dispatch when needed.',
    trgBtn: 'Run AI Triage Assessment',
    trgRunning: 'Analyzing Symptoms...',

    // Shop
    shpKicker: 'Hospital Pharmacy & Store',
    shpTitle: 'Pet Shop & Veterinary Supplies',
    shpSubtitle:
      'Nutrition, wound care, and daily accessories. Proceeds help support shelter care.',
    shpSearchPlaceholder: 'Search products...',
    shpAddToCart: 'Add to Cart',
    shpOutOfStock: 'Out of Stock',
    shpCartTitle: 'Order Summary',

    // Adoption
    adpKicker: 'Shelter Adoption Center',
    adpTitle: 'Adopt a Recovered Companion',
    adpSubtitle:
      'Every animal listed here has completed veterinary rehabilitation and vaccination at Pets Care Hospital and is ready for a safe permanent home.',
    adpApplyBtn: 'Apply to Adopt',

    // Donate
    donKicker: 'Community Rescue Fund',
    donTitle: 'Support Emergency Veterinary Care',
    donSubtitle:
      'Contributions directly pay for trauma surgery, antibiotics, rabies vaccinations, and food for rescued street animals.',
    donTotalTitle: 'Total Verified Contributions',
    donRecentTitle: 'Recent Contributions',

    // Appointments
    aptKicker: 'Scheduled Clinical Visits',
    aptTitle: 'Book a Veterinary Appointment',
    aptSubtitle:
      'Schedule routine health checkups, rabies or core vaccinations, dental cleaning, or surgical consultations with our veterinary specialists.',
    aptBookBtn: 'Confirm Appointment',
    aptYourVisits: 'Your Scheduled Visits',

    // Common / PWA
    installApp: 'Install App',
    getApp: 'Get App',
    installDesktopTooltip: 'Install Desktop Web App',
    installMobileTooltip: 'Install Pets Care Hospital App',
    alertsActive: 'Alerts Active',
    enablePush: 'Enable Push Alerts',
    refresh: 'Refresh',
    offlineBanner: 'You are offline. Cached pages remain readable; submissions will resume when reconnected.',
  },
  bn: {
    brand: 'পেটস কেয়ার হাসপাতাল',
    navEmergency: 'জরুরি রেসকিউ',
    navEmergencyRescue: 'জরুরি রেসকিউ',
    navTrack: 'ট্র্যাক করুন',
    navLiveTracking: 'লাইভ ট্র্যাকিং',
    navTriage: 'এআই ট্রায়াজ',
    navShop: 'পেট শপ',
    navAdoption: 'দত্তক নিন',
    navDonate: 'ডোনেট',
    navAppointments: 'অ্যাপয়েন্টমেন্ট',
    tabHome: 'হোম',
    tabTriage: 'ট্রায়াজ',
    tabBooking: 'বুকিং',
    tabShop: 'পেট শপ',
    tabPortal: 'পোর্টাল',
    menuMore: 'আরও অপশন',
    signIn: 'সাইন ইন',
    signInRegister: 'সাইন ইন / রেজিস্টার',
    signOut: 'সাইন আউট',
    myPortal: 'আমার পোর্টাল',
    doctorPortal: 'ডাক্তার পোর্টাল',
    rescuePortal: 'রেসকিউ পোর্টাল',
    adminPortal: 'অ্যাডমিন পোর্টাল',
    staffPortal: 'স্টাফ পোর্টাল',
    openPortal: 'পোর্টাল খুলুন',
    modeDark: 'ডার্ক',
    modeBright: 'ব্রাইট',
    langSwitchLabel: 'EN',
    footerDesc:
      'বাংলাদেশজুড়ে ২৪/৭ জরুরি প্রাণী উদ্ধার, ভেটেরিনারি চিকিৎসা, এআই ট্রায়াজ সহায়তা, ফার্মেসি এবং শেল্টার দত্তক সেবা।',
    footerServices: 'সেবাসমূহ',
    footerPortals: 'রোল পোর্টাল',
    footerEmergency: '২৪/৭ জরুরি রেসকিউ',
    footerTriage: 'এআই ভেটেরিনারি ট্রায়াজ',
    footerTrack: 'রেসকিউ স্ট্যাটাস ট্র্যাক',
    footerAppointments: 'ডাক্তারের অ্যাপয়েন্টমেন্ট',
    footerShop: 'পেট শপ ও ফার্মেসি',
    footerAdoption: 'দত্তক কেন্দ্র',
    footerDonate: 'রেসকিউ ফান্ডে সহায়তা',
    footerCustomerPortal: 'কাস্টমার পোর্টাল',
    footerDoctorDesk: 'ভেটেরিনারি ডাক্তার ডেস্ক',
    footerRescueUnit: 'রেসকিউ ডিসপ্যাচ ইউনিট',
    footerHospitalAdmin: 'হাসপাতাল অ্যাডমিনিস্ট্রেশন',
    footerHotline: 'হটলাইন: +880 1700-000-000',
    footerRights: 'সর্বস্বত্ব সংরক্ষিত।',
    footerDistricts: 'ঢাকা · খুলনা · রাজশাহী · পাবনা · সাতক্ষীরা',

    // Home
    heroKicker: '২৪/৭ ভেটেরিনারি ও রেসকিউ অপারেশন · বাংলাদেশ',
    heroTitle: 'বিপন্ন প্রাণীর জন্য তাৎক্ষণিক উদ্ধার ও জরুরি চিকিৎসাসেবা।',
    heroSubtitle:
      'কয়েক মিনিটেই স্থানীয় রেসকিউ টিম পাঠান, পরিবহনের আগে এআই লক্ষণ যাচাই করুন, রিয়েল-টাইমে চিকিৎসার অগ্রগতি দেখুন অথবা সুস্থ হওয়া প্রাণী দত্তক নিন।',
    heroCtaEmergency: 'জরুরি রেসকিউ অনুরোধ',
    heroCtaTriage: 'এআই ট্রায়াজ শুরু করুন',
    heroStatDistrictsValue: '৫',
    heroStatDistricts: 'সক্রিয় রেসকিউ জেলা',
    heroStatDispatchValue: '২৪/৭',
    heroStatDispatch: 'জরুরি ডিসপ্যাচ ডেস্ক',
    heroStatTrackingValue: '৫-স্টেজ',
    heroStatTracking: 'লাইভ কেস ট্র্যাকিং',
    capKicker: 'হাসপাতালের সক্ষমতা',
    capHeading: 'উদ্ধার থেকে সুস্থতা ও দত্তক — সবকিছু এক সমন্বিত প্ল্যাটফর্মে।',
    cap1Title: 'এলাকাভিত্তিক জরুরি রেসকিউ ও লাইভ কেস ট্র্যাকিং',
    cap1Desc:
      'ছবি, জেলা এবং সঠিক ঠিকানা জমা দিন। সিস্টেম স্বয়ংক্রিয়ভাবে নিকটতম সক্রিয় রেসকিউ টিম এবং সংশ্লিষ্ট বিশেষজ্ঞ ডাক্তার নির্ধারণ করবে। কেস আইডি দিয়ে প্রতিটি ধাপ লাইভ ট্র্যাক করুন।',
    cap1Link1: 'জরুরি কেস জমা দিন',
    cap1Link2: 'কেস ট্র্যাক করুন',
    cap2Title: 'এআই ভেটেরিনারি ট্রায়াজ ও ক্লিনিক বুকিং',
    cap2Desc:
      'লক্ষণ লিখে বা ছবি আপলোড করে তাৎক্ষণিক জরুরি মাত্রা ও নিরাপদ প্রাথমিক চিকিৎসা জানুন — অথবা নিয়মিত ভিজিটের অ্যাপয়েন্টমেন্ট বুক করুন।',
    cap2Link1: 'ট্রায়াজ শুরু করুন',
    cap2Link2: 'অ্যাপয়েন্টমেন্ট বুক করুন',
    cap3Title: 'ভেটেরিনারি ফার্মেসি ও পেট শপ',
    cap3Desc:
      'বিশেষজ্ঞ-অনুমোদিত খাবার, ক্ষত পরিচর্যার স্প্রে, ভিটামিন এবং প্রয়োজনীয় সামগ্রী ক্যাশ অন ডেলিভারি বা SSLCommerz-এ অর্ডার করুন।',
    cap3Link: 'পণ্য দেখুন',
    cap4Title: 'শেল্টার দত্তক ও স্বচ্ছ রেসকিউ তহবিল',
    cap4Desc:
      'উদ্ধার হওয়া প্রাণীরা সুস্থ ও টিকাদান সম্পন্ন হলে দত্তক কেন্দ্রে যুক্ত হয়। আপনার প্রতিটি অনুদান সরাসরি জরুরি ওষুধ, ভ্যাকসিন এবং শেল্টারের খাবারে ব্যয় হয়।',
    cap4Link1: 'দত্তকযোগ্য প্রাণী দেখুন',
    cap4Link2: 'রেসকিউ ফান্ডে অনুদান দিন',
    coordKicker: 'ক্লিনিক্যাল সমন্বয়',
    coordTitle: 'ডাক্তার, রেসকিউ টিম, কাস্টমার ও অ্যাডমিনের জন্য আলাদা রোল পোর্টাল।',
    coordDesc:
      'প্রতিটি রেসকিউ মিশন, প্রেসক্রিপশন, অর্ডার অনুমোদন এবং দত্তক সিদ্ধান্ত এক প্ল্যাটফর্মে সমন্বিত থাকে যাতে জরুরি সময়ে কোনো তথ্য বাদ না পড়ে।',
    coordPoint1: 'অ্যাডমিন, ডাক্তার, রেসকিউ ও কাস্টমারের জন্য নিরাপদ রোল-ভিত্তিক অ্যাক্সেস।',
    coordPoint2: 'আবেদনের সাথে সাথেই রেসকিউ ইউনিটের ফোন ও বিশেষজ্ঞ ডাক্তারের তথ্য দেখানো হয়।',
    coordCta: 'রোল পোর্টালে সাইন ইন করুন',

    // Auth
    authTabSignIn: 'সাইন ইন',
    authTabRegister: 'নতুন কাস্টমার',
    authTabAdminSetup: 'প্রথমবার অ্যাডমিন সেটআপ',
    authGoogle: 'Google দিয়ে চালিয়ে যান',
    authOrCredentials: 'অথবা হাসপাতালের অ্যাকাউন্ট দিয়ে সাইন ইন করুন',
    authPortalRole: 'পোর্টাল রোল',
    authUsername: 'ইউজারনেম বা ইমেইল',
    authPassword: 'পাসওয়ার্ড',
    authSigningIn: 'সাইন ইন হচ্ছে...',
    authQuickDemo: 'দ্রুত ডেমো পোর্টাল অ্যাক্সেস',
    authQuickDemoSub: 'যেকোনো রোল পোর্টাল দেখতে প্রি-সিডেড অ্যাকাউন্ট বেছে নিন:',
    authFill: 'পূরণ করুন',

    // Emergency
    emgKicker: '২৪/৭ দ্রুত ডিসপ্যাচ',
    emgTitle: 'জরুরি প্রাণী উদ্ধার আবেদন',
    emgSubtitle:
      'নিকটতম রেসকিউ টিম পাঠাতে এবং সংশ্লিষ্ট ভেটেরিনারি ডাক্তারকে জানাতে ঘটনার বিবরণ জমা দিন।',
    emgTriageCta: 'প্রাথমিক চিকিৎসা গাইড চান? এআই ট্রায়াজ ব্যবহার করুন',
    emgSubmitBtn: 'জরুরি রেসকিউ পাঠান',
    emgSubmitting: 'রেসকিউ ইউনিট পাঠানো হচ্ছে...',
    emgHotline: 'জরুরি হটলাইন',
    emgNextTitle: 'পরবর্তী ধাপসমূহ',

    // Track
    trkKicker: 'রিয়েল-টাইম কেস ট্র্যাকার',
    trkTitle: 'জরুরি রেসকিউ ও চিকিৎসা ট্র্যাক করুন',
    trkSubtitle:
      'আবেদন আইডি (যেমন #1, #2, #4) অথবা আপনার নাম ও ফোন নম্বর দিয়ে লাইভ অগ্রগতি দেখুন।',
    trkBtn: 'স্ট্যাটাস দেখুন',
    trkChecking: 'যাচাই হচ্ছে...',

    // Triage
    trgKicker: 'ক্লিনিক্যাল সিদ্ধান্ত সহায়তা',
    trgTitle: 'এআই ভেটেরিনারি ট্রায়াজ অ্যাসিস্ট্যান্ট',
    trgSubtitle:
      'লক্ষণের তীব্রতা যাচাই করুন, পরিবহনের আগে নিরাপদ প্রাথমিক পরিচর্যা জানুন এবং প্রয়োজনে সরাসরি জরুরি রেসকিউতে পাঠান।',
    trgBtn: 'এআই ট্রায়াজ বিশ্লেষণ চালান',
    trgRunning: 'লক্ষণ বিশ্লেষণ করা হচ্ছে...',

    // Shop
    shpKicker: 'হাসপাতাল ফার্মেসি ও স্টোর',
    shpTitle: 'পেট শপ ও ভেটেরিনারি সামগ্রী',
    shpSubtitle:
      'পুষ্টিকর খাবার, ওষুধ এবং নিত্যপ্রয়োজনীয় সামগ্রী। বিক্রির অর্থ শেল্টারের প্রাণীদের সেবায় ব্যবহৃত হয়।',
    shpSearchPlaceholder: 'পণ্য খুঁজুন...',
    shpAddToCart: 'কার্টে যোগ করুন',
    shpOutOfStock: 'স্টক শেষ',
    shpCartTitle: 'অর্ডার সারাংশ',

    // Adoption
    adpKicker: 'শেল্টার দত্তক কেন্দ্র',
    adpTitle: 'সুস্থ হওয়া প্রাণী দত্তক নিন',
    adpSubtitle:
      'এখানে তালিকাভুক্ত প্রতিটি প্রাণী পেটস কেয়ার হাসপাতালে চিকিৎসা ও টিকাদান সম্পন্ন করে নিরাপদ বাড়ির জন্য প্রস্তুত।',
    adpApplyBtn: 'দত্তকের আবেদন করুন',

    // Donate
    donKicker: 'কমিউনিটি রেসকিউ ফান্ড',
    donTitle: 'জরুরি ভেটেরিনারি সেবায় সহায়তা করুন',
    donSubtitle:
      'আপনার অনুদান সরাসরি পথপ্রাণীদের জরুরি অপারেশন, ওষুধ, জলাতঙ্ক টিকা এবং খাবারের জন্য ব্যয় হয়।',
    donTotalTitle: 'মোট যাচাইকৃত অনুদান',
    donRecentTitle: 'সাম্প্রতিক অনুদানসমূহ',

    // Appointments
    aptKicker: 'নির্ধারিত ক্লিনিক ভিজিট',
    aptTitle: 'ভেটেরিনারি অ্যাপয়েন্টমেন্ট বুক করুন',
    aptSubtitle:
      'নিয়মিত স্বাস্থ্য পরীক্ষা, টিকাদান, দাঁতের যত্ন বা সার্জারি পরামর্শের জন্য বিশেষজ্ঞ ডাক্তারের সময় নির্ধারণ করুন।',
    aptBookBtn: 'অ্যাপয়েন্টমেন্ট নিশ্চিত করুন',
    aptYourVisits: 'আপনার নির্ধারিত ভিজিটসমূহ',

    // Common / PWA
    installApp: 'অ্যাপ ইনস্টল',
    getApp: 'অ্যাপ ইনস্টল',
    installDesktopTooltip: 'ডেস্কটপ ওয়েব অ্যাপ ইনস্টল করুন',
    installMobileTooltip: 'পেটস কেয়ার হাসপাতাল অ্যাপ ইনস্টল করুন',
    alertsActive: 'অ্যালার্ট চালু',
    enablePush: 'পুশ অ্যালার্ট চালু করুন',
    refresh: 'রিফ্রেশ',
    offlineBanner: 'আপনি অফলাইনে আছেন। ক্যাশ করা পেজ দেখা যাবে; ইন্টারনেট ফিরে এলে আবেদন জমা দিতে পারবেন।',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

interface PreferencesContextValue {
  theme: ThemeMode;
  lang: LanguageCode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (next: LanguageCode) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage access issues
    }
    return 'light';
  });

  const [lang, setLangState] = useState<LanguageCode>(() => {
    if (typeof window === 'undefined') return 'en';
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'bn' || saved === 'en') return saved;
    } catch {
      // ignore storage access issues
    }
    return 'en';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), []);
  const toggleTheme = useCallback(
    () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')),
    [],
  );

  const setLang = useCallback((next: LanguageCode) => setLangState(next), []);
  const toggleLang = useCallback(
    () => setLangState((prev) => (prev === 'en' ? 'bn' : 'en')),
    [],
  );

  const t = useCallback(
    (key: TranslationKey): string => TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key],
    [lang],
  );

  return (
    <PreferencesContext.Provider
      value={{ theme, lang, setTheme, toggleTheme, setLang, toggleLang, t }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}
