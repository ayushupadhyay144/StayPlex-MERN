import i18n from "i18next";
import { initReactI18next } from "react-i18next";
const en = {
    tagline: "Find Your Stay. Anywhere in India.",
    nav: { home: "Home", hotels: "Hotels", pg: "PG & Hostels", rooms: "Rooms", flats: "Flats & Apartments", explore: "Explore", offers: "Offers", list: "List Your Property", login: "Login", register: "Register", dashboard: "My dashboard", owner: "Owner dashboard", admin: "Admin panel", wishlist: "Wishlist", compare: "Compare", account: "Manage account", logout: "Logout", help: "Help" },
    hero: { title: "A stay for every chapter of life in India", sub: "Hotels for the weekend, a PG for the semester, a flat for the new job. Search verified stays in one place." },
    tabs: { hotel: "Hotels", pg: "PG", room: "Rooms", flat: "Flats", hostel: "Hostels", homestay: "Homestays" },
    search: { destination: "Destination", city: "City or locality", checkIn: "Check-in", checkOut: "Check-out", guests: "Guests", rooms: "Rooms", type: "Property type", budget: "Monthly budget", moveIn: "Move-in date", occupancy: "Occupancy", search: "Search", any: "Any", placeholder: "City, locality or PIN code", nearMe: "Use my location" },
    sections: { destinations: "Popular destinations", destinationsSub: "Stays across the country, from metros to hill towns.", categories: "Explore by stay type", featured: "Featured stays", verified: "Verified by StayPlex", budget: "Budget-friendly stays", luxury: "Luxury stays", student: "For students", professional: "For working professionals", offers: "Latest offers", how: "How StayPlex works", why: "Why choose StayPlex", faq: "Frequently asked questions", viewAll: "View all", demoNote: "Demonstration listing" },
    filters: { title: "Filters", price: "Price range", min: "Min", max: "Max", verified: "Verified only", amenities: "Amenities", gender: "PG preference", occupancy: "Occupancy", furnishing: "Furnishing", clear: "Clear all", sort: "Sort by", relevance: "Relevance", priceAsc: "Price: low to high", priceDesc: "Price: high to low", newest: "Newest", results: "{{count}} stays found", none: "No stays match these filters", grid: "Grid", list: "List", map: "Map" },
    common: { perNight: "per night", perMonth: "per month", verified: "Verified", book: "Request booking", apply: "Apply to rent", save: "Save", saved: "Saved", compare: "Compare", share: "Share", details: "View details", signInFirst: "Please sign in to continue", loading: "Loading…", retry: "Try again", cancel: "Cancel", submit: "Submit" },
    dash: { overview: "Overview", bookings: "Bookings", rentals: "Rental applications", saved: "Saved stays", tickets: "Support tickets", profile: "Profile", properties: "My properties", applications: "Applications", empty: "Nothing here yet" },
    footer: { company: "Company", about: "About StayPlex", contact: "Contact & help", stays: "Stays", legal: "Policies", privacy: "Privacy policy", terms: "Terms & conditions", refund: "Cancellation & refund", cookies: "Cookie policy", newsletter: "Get stay ideas and offers", subscribe: "Subscribe", email: "Your email", built: "Founded and developed by Ayush Upadhyay" },
};
const hi = {
    tagline: "अपना ठिकाना खोजें। भारत में कहीं भी।",
    nav: { home: "होम", hotels: "होटल", pg: "पीजी और हॉस्टल", rooms: "कमरे", flats: "फ्लैट और अपार्टमेंट", explore: "खोजें", offers: "ऑफ़र", list: "अपनी प्रॉपर्टी जोड़ें", login: "लॉगिन", register: "रजिस्टर", dashboard: "मेरा डैशबोर्ड", owner: "ओनर डैशबोर्ड", admin: "एडमिन पैनल", wishlist: "विशलिस्ट", compare: "तुलना", account: "खाता प्रबंधित करें", logout: "लॉगआउट", help: "सहायता" },
    hero: { title: "भारत में ज़िंदगी के हर पड़ाव के लिए एक ठिकाना", sub: "वीकेंड के लिए होटल, सेमेस्टर के लिए पीजी, नई नौकरी के लिए फ्लैट। सत्यापित ठिकाने एक ही जगह खोजें।" },
    tabs: { hotel: "होटल", pg: "पीजी", room: "कमरे", flat: "फ्लैट", hostel: "हॉस्टल", homestay: "होमस्टे" },
    search: { destination: "गंतव्य", city: "शहर या इलाका", checkIn: "चेक-इन", checkOut: "चेक-आउट", guests: "मेहमान", rooms: "कमरे", type: "प्रॉपर्टी का प्रकार", budget: "मासिक बजट", moveIn: "शिफ्ट होने की तारीख", occupancy: "ऑक्यूपेंसी", search: "खोजें", any: "कोई भी", placeholder: "शहर, इलाका या पिन कोड", nearMe: "मेरी लोकेशन इस्तेमाल करें" },
    sections: { destinations: "लोकप्रिय गंतव्य", destinationsSub: "महानगरों से पहाड़ी कस्बों तक, देश भर में ठिकाने।", categories: "ठहरने के प्रकार से खोजें", featured: "चुनिंदा ठिकाने", verified: "StayPlex द्वारा सत्यापित", budget: "किफ़ायती ठिकाने", luxury: "लक्ज़री ठिकाने", student: "छात्रों के लिए", professional: "कामकाजी लोगों के लिए", offers: "नए ऑफ़र", how: "StayPlex कैसे काम करता है", why: "StayPlex क्यों चुनें", faq: "अक्सर पूछे जाने वाले सवाल", viewAll: "सभी देखें", demoNote: "डेमो लिस्टिंग" },
    filters: { title: "फ़िल्टर", price: "कीमत सीमा", min: "न्यूनतम", max: "अधिकतम", verified: "केवल सत्यापित", amenities: "सुविधाएँ", gender: "पीजी वरीयता", occupancy: "ऑक्यूपेंसी", furnishing: "फ़र्निशिंग", clear: "सब हटाएँ", sort: "क्रम", relevance: "प्रासंगिकता", priceAsc: "कीमत: कम से ज़्यादा", priceDesc: "कीमत: ज़्यादा से कम", newest: "नवीनतम", results: "{{count}} ठिकाने मिले", none: "इन फ़िल्टर से कोई ठिकाना नहीं मिला", grid: "ग्रिड", list: "सूची", map: "नक्शा" },
    common: { perNight: "प्रति रात", perMonth: "प्रति माह", verified: "सत्यापित", book: "बुकिंग का अनुरोध करें", apply: "किराये के लिए आवेदन करें", save: "सेव करें", saved: "सेव किया", compare: "तुलना करें", share: "शेयर", details: "विवरण देखें", signInFirst: "जारी रखने के लिए कृपया साइन इन करें", loading: "लोड हो रहा है…", retry: "फिर कोशिश करें", cancel: "रद्द करें", submit: "जमा करें" },
    dash: { overview: "सारांश", bookings: "बुकिंग", rentals: "किराया आवेदन", saved: "सेव किए ठिकाने", tickets: "सहायता टिकट", profile: "प्रोफ़ाइल", properties: "मेरी प्रॉपर्टी", applications: "आवेदन", empty: "अभी यहाँ कुछ नहीं है" },
    footer: { company: "कंपनी", about: "StayPlex के बारे में", contact: "संपर्क और सहायता", stays: "ठिकाने", legal: "नीतियाँ", privacy: "गोपनीयता नीति", terms: "नियम और शर्तें", refund: "रद्दीकरण और रिफंड", cookies: "कुकी नीति", newsletter: "ठहरने के सुझाव और ऑफ़र पाएँ", subscribe: "सब्सक्राइब", email: "आपका ईमेल", built: "संस्थापक और डेवलपर: आयुष उपाध्याय" },
};
if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
        resources: { en: { translation: en }, hi: { translation: hi } },
        lng: "en",
        fallbackLng: "en",
        interpolation: { escapeValue: false },
    });
}
export default i18n;
