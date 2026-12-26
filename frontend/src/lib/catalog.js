export const SHORT_CATEGORIES = ["hotel", "resort", "homestay", "guest_house", "villa", "service_apartment"];
export const LONG_CATEGORIES = ["pg", "room", "shared_room", "flat", "hostel", "house"];
export const CATEGORY_LABELS = {
    hotel: "Hotel",
    resort: "Resort",
    homestay: "Homestay",
    guest_house: "Guest house",
    villa: "Villa",
    service_apartment: "Service apartment",
    pg: "PG",
    room: "Single room",
    shared_room: "Shared room",
    flat: "Flat / Apartment",
    hostel: "Hostel",
    house: "Independent house",
};
export const AMENITIES = [
    { key: "wifi", label: "Wi-Fi" },
    { key: "ac", label: "AC" },
    { key: "parking", label: "Parking" },
    { key: "food", label: "Food available" },
    { key: "attached_bathroom", label: "Attached bathroom" },
    { key: "kitchen", label: "Kitchen" },
    { key: "laundry", label: "Laundry" },
    { key: "gym", label: "Gym" },
    { key: "pool", label: "Swimming pool" },
    { key: "pet_friendly", label: "Pet-friendly" },
    { key: "family_friendly", label: "Family-friendly" },
    { key: "power_backup", label: "Power backup" },
];
export const AMENITY_LABELS = Object.fromEntries(AMENITIES.map((a) => [a.key, a.label]));
export const GENDER_LABELS = {
    any: "Anyone",
    boys: "Boys",
    girls: "Girls",
    coliving: "Co-living",
};
export const OCCUPANCY_LABELS = { single: "Single", double: "Double", triple: "Triple" };
export const FURNISHING_LABELS = {
    furnished: "Furnished",
    semi_furnished: "Semi-furnished",
    unfurnished: "Unfurnished",
};
export const CITIES = [
    { city: "Lucknow", state: "Uttar Pradesh" },
    { city: "Delhi", state: "Delhi" },
    { city: "Noida", state: "Uttar Pradesh" },
    { city: "Gurugram", state: "Haryana" },
    { city: "Mumbai", state: "Maharashtra" },
    { city: "Bengaluru", state: "Karnataka" },
    { city: "Hyderabad", state: "Telangana" },
    { city: "Pune", state: "Maharashtra" },
    { city: "Chennai", state: "Tamil Nadu" },
    { city: "Kolkata", state: "West Bengal" },
    { city: "Jaipur", state: "Rajasthan" },
    { city: "Ahmedabad", state: "Gujarat" },
    { city: "Chandigarh", state: "Chandigarh" },
    { city: "Dehradun", state: "Uttarakhand" },
    { city: "Varanasi", state: "Uttar Pradesh" },
    { city: "Kanpur", state: "Uttar Pradesh" },
    { city: "Goa", state: "Goa" },
    { city: "Indore", state: "Madhya Pradesh" },
    { city: "Bhopal", state: "Madhya Pradesh" },
    { city: "Patna", state: "Bihar" },
    { city: "Kochi", state: "Kerala" },
    { city: "Thiruvananthapuram", state: "Kerala" },
    { city: "Coimbatore", state: "Tamil Nadu" },
    { city: "Nagpur", state: "Maharashtra" },
    { city: "Surat", state: "Gujarat" },
    { city: "Vadodara", state: "Gujarat" },
    { city: "Udaipur", state: "Rajasthan" },
    { city: "Jodhpur", state: "Rajasthan" },
    { city: "Amritsar", state: "Punjab" },
    { city: "Ludhiana", state: "Punjab" },
    { city: "Shimla", state: "Himachal Pradesh" },
    { city: "Manali", state: "Himachal Pradesh" },
    { city: "Rishikesh", state: "Uttarakhand" },
    { city: "Agra", state: "Uttar Pradesh" },
    { city: "Prayagraj", state: "Uttar Pradesh" },
    { city: "Ranchi", state: "Jharkhand" },
    { city: "Bhubaneswar", state: "Odisha" },
    { city: "Guwahati", state: "Assam" },
    { city: "Visakhapatnam", state: "Andhra Pradesh" },
    { city: "Mysuru", state: "Karnataka" },
    { city: "Srinagar", state: "Jammu and Kashmir" },
    { city: "Raipur", state: "Chhattisgarh" },
];
export const STATES = Array.from(new Set(CITIES.map((c) => c.state))).sort();
export const inr = (n) => `₹${new Intl.NumberFormat("en-IN").format(Math.round(n))}`;
export function isoDate(d) {
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function addDays(iso, days) {
    const d = new Date(`${iso}T00:00:00`);
    d.setDate(d.getDate() + days);
    return isoDate(d);
}
/** Whole nights between two yyyy-mm-dd dates; 0 when the range is empty or invalid. */
export function nightsBetween(checkIn, checkOut) {
    const a = Date.parse(`${checkIn}T00:00:00Z`);
    const b = Date.parse(`${checkOut}T00:00:00Z`);
    if (Number.isNaN(a) || Number.isNaN(b))
        return 0;
    return Math.max(0, Math.round((b - a) / 86400000));
}
export function formatDate(iso) {
    return new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
/** Normalises an Indian mobile number to +91XXXXXXXXXX, or null when it is not one. */
export function toIndianE164(input) {
    const digits = input.replace(/\D/g, "").replace(/^(91|0)(?=[6-9]\d{9}$)/, "");
    return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}
export function errorMessage(e) {
    if (e && typeof e === "object" && "message" in e && typeof e.message === "string")
        return e.message;
    return "Something went wrong. Please try again.";
}
