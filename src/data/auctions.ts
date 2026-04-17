import cycle1 from "@/assets/cycle-1.jpg";
import cycle2 from "@/assets/cycle-2.jpg";
import cycle3 from "@/assets/cycle-3.jpg";
import hero from "@/assets/hero-cycle.jpg";

export type Auction = {
  id: string;
  image: string;
  title: string;
  brand: string;
  year: number;
  category: string;
  condition: "New" | "Like New" | "Good" | "Fair";
  seller: string;
  sellerInitial: string;
  timeLeft: string;
  currentBid: number;
  baseBid: number;
  bids: number;
  watching: number;
  description: string;
  endingSoon: boolean;
  specs: { frame: string; gears: string; brakes: string; wheel: string; weight: string; color: string };
};

export const auctions: Auction[] = [
  {
    id: "a1",
    image: cycle1,
    title: "Trek FX3 Disc — 2023 Model",
    brand: "Trek",
    year: 2023,
    category: "Hybrid",
    condition: "New",
    seller: "Arjun K.",
    sellerInitial: "A",
    timeLeft: "1h 30m",
    currentBid: 8500,
    baseBid: 6000,
    bids: 12,
    watching: 24,
    description:
      "Brand new Trek FX3 Disc, purchased last semester but never used. Still has original packaging. Perfect for campus commuting — lightweight aluminum frame, hydraulic disc brakes, and a smooth 24-speed drivetrain.",
    endingSoon: true,
    specs: { frame: "Alpha Aluminum", gears: "24-speed (3×8)", brakes: "Hydraulic Disc", wheel: "700c", weight: "10.4 kg", color: "Matte Black" },
  },
  {
    id: "a2",
    image: cycle2,
    title: "Giant Talon 3 Mountain Bike",
    brand: "Giant",
    year: 2022,
    category: "Mountain",
    condition: "Like New",
    seller: "Priya S.",
    sellerInitial: "P",
    timeLeft: "3h 30m",
    currentBid: 4200,
    baseBid: 3000,
    bids: 7,
    watching: 11,
    description:
      "Hardly used Giant Talon 3, ideal for trails around campus and beyond. Smooth shifting, strong brakes, and a comfortable ride.",
    endingSoon: false,
    specs: { frame: "ALUXX Aluminum", gears: "21-speed", brakes: "Mechanical Disc", wheel: "27.5\"", weight: "13.8 kg", color: "Forest Green" },
  },
  {
    id: "a3",
    image: cycle3,
    title: "Firefox Tread 700C City Bike",
    brand: "Firefox",
    year: 2021,
    category: "City",
    condition: "Good",
    seller: "Rahul M.",
    sellerInitial: "R",
    timeLeft: "8h 0m",
    currentBid: 3100,
    baseBid: 2500,
    bids: 5,
    watching: 9,
    description: "Reliable city bike, perfect for daily commute between hostel and academic blocks.",
    endingSoon: false,
    specs: { frame: "Steel", gears: "7-speed", brakes: "V-Brake", wheel: "700c", weight: "12.5 kg", color: "Sky Blue" },
  },
  {
    id: "a4",
    image: hero,
    title: "Hero Sprint Pro Road Bike",
    brand: "Hero",
    year: 2022,
    category: "Road",
    condition: "Good",
    seller: "Sneha T.",
    sellerInitial: "S",
    timeLeft: "12h 15m",
    currentBid: 5400,
    baseBid: 4000,
    bids: 9,
    watching: 16,
    description: "Lightweight road bike for speed lovers. Great condition, fresh tune-up done.",
    endingSoon: false,
    specs: { frame: "Aluminum", gears: "14-speed", brakes: "Caliper", wheel: "700c", weight: "11.2 kg", color: "Red" },
  },
];
