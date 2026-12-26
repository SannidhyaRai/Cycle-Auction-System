// Keep these in step with listingSchema in backend/src/validation.ts.
export const CATEGORIES = ["Road", "Mountain", "Hybrid", "City", "Electric", "Vintage"];
export const CONDITIONS = ["New", "Like New", "Good", "Fair"];
export const DURATIONS = ["12", "24", "48", "72"];

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const LIMITS = { title: 100, shortText: 45, description: 1000, price: 999_999, minYear: 1900 };

export const formatRupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
