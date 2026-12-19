export type Lawyer = {
  id: string;
  name: string;
  firm: string;
  areas: string[];
  location: string;
  years: number;
  rating: number;
  reviews: number;
  fee: number; // RM per 30-minute consultation
  languages: string[];
  bio: string;
  slots: string[];
  videoComfortable?: boolean;
};

export const AREAS = ["All", "Dismissal", "Unpaid wages", "Contracts", "Overtime and leave", "Workplace disputes"];

export const SLOTS = ["Today 7:30 PM", "Tomorrow 10:00 AM", "Tomorrow 3:00 PM", "Thu 11:30 AM"];

/** Sample profiles for the prototype. They are fictional and clearly labelled as samples in the UI. */
export const LAWYERS: Lawyer[] = [
  {
    id: "l1",
    name: "Nurul Aisyah Rahman",
    firm: "Rahman & Partners",
    areas: ["Dismissal", "Workplace disputes"],
    location: "Kuala Lumpur",
    years: 9,
    rating: 4.9,
    reviews: 128,
    fee: 120,
    languages: ["English", "Bahasa Melayu"],
    bio: "Helps employees who were dismissed or pushed to resign. Explains your options and the time limits in plain language.",
    slots: SLOTS,
  },
  {
    id: "l2",
    name: "Daniel Tan Wei Ming",
    firm: "Tan Wei Ming Chambers",
    areas: ["Unpaid wages", "Contracts"],
    location: "Petaling Jaya",
    years: 6,
    rating: 4.7,
    reviews: 74,
    fee: 90,
    languages: ["English", "Mandarin", "Bahasa Melayu"],
    bio: "Focuses on unpaid salary claims and reviewing employment contracts before you sign.",
    slots: SLOTS,
  },
  {
    id: "l3",
    name: "Priya Nair",
    firm: "Nair Legal",
    areas: ["Overtime and leave", "Contracts"],
    location: "Johor Bahru",
    years: 12,
    rating: 4.8,
    reviews: 203,
    fee: 150,
    languages: ["English", "Tamil", "Bahasa Melayu"],
    bio: "Advises both employees and small employers on working hours, overtime, and leave entitlements.",
    slots: SLOTS,
  },
  {
    id: "l4",
    name: "Lim Jia Hao",
    firm: "JH Lim & Co.",
    areas: ["Dismissal", "Unpaid wages"],
    location: "Penang",
    years: 4,
    rating: 4.6,
    reviews: 41,
    fee: 80,
    languages: ["English", "Mandarin", "Hokkien"],
    bio: "Affordable first consultations for people who are unsure where to start.",
    slots: SLOTS,
  },
  {
    id: "l5",
    name: "Ahmad Faizal Hamzah",
    firm: "Faizal Hamzah Advocates",
    areas: ["Workplace disputes", "Dismissal", "Contracts"],
    location: "Shah Alam",
    years: 15,
    rating: 4.9,
    reviews: 311,
    fee: 200,
    languages: ["English", "Bahasa Melayu"],
    bio: "Experienced with the Industrial Relations Department process and the Industrial Court.",
    slots: SLOTS,
  },
];
