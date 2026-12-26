export type TitleFields = { title?: string | null; brand?: string | null; model?: string | null };

/** The seller's title. Listings made before titles were saved use the brand and model. */
export const cycleTitle = ({ title, brand, model }: TitleFields) =>
  title || `${brand ?? "Bike"} ${model ?? ""}`.trim();

export const formatRupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
