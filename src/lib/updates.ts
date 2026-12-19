export type LawUpdate = {
  id: string;
  title: string;
  date: string;
  topic: string;
  summary: string;
  why: string;
  url: string;
};

export const TOPICS = ["All", "Wages", "Leave", "Termination", "Contracts"];

/**
 * Sample entries for the prototype. They are NOT real law changes.
 * In the full system an admin reviews each update before it is published and sent to users.
 */
export const UPDATES: LawUpdate[] = [
  { id: "u1", topic: "Wages", date: "Sample, 1 Dec 2026", title: "Sample update: a change to salary payment rules", summary: "A demo card showing how a change to wage rules would look. The real system lists the Act or order that changed, and what is new.", why: "You would see why it matters to you, for example if your pay or deductions are affected.", url: "https://jtksm.gov.my/en/services/registration-place-employment/acts-guidelines" },
  { id: "u2", topic: "Leave", date: "Sample, 24 Nov 2026", title: "Sample update: new guidance on leave entitlements", summary: "A demo card for a new guideline from the Department of Labour about leave.", why: "If you asked the AI about leave before, you would also get a notification like this.", url: "https://jtksm.gov.my/en/services/registration-place-employment/acts-guidelines" },
  { id: "u3", topic: "Termination", date: "Sample, 10 Nov 2026", title: "Sample update: process change for dismissal claims", summary: "A demo card for a change in how dismissal representations are handled.", why: "Time limits matter in dismissal cases, so these updates would be marked as important.", url: "https://jpp.mohr.gov.my/en/ems-dismissal-seksyen-20/" },
  { id: "u4", topic: "Contracts", date: "Sample, 2 Nov 2026", title: "Sample update: reminder to give a written contract", summary: "A demo card reminding employers to give employees a written contract of service.", why: "A written contract makes it easier to prove your salary and notice period.", url: "https://jtksm.gov.my/en/services/registration-place-employment/acts-guidelines" },
  { id: "u5", topic: "Wages", date: "Sample, 20 Oct 2026", title: "Sample update: reminder about overtime records", summary: "A demo card about keeping records of overtime hours.", why: "If you claim unpaid overtime, a log of dates and hours helps.", url: "https://jtksm.gov.my/en/services/registration-place-employment/acts-guidelines" },
  { id: "u6", topic: "Leave", date: "Sample, 5 Oct 2026", title: "Sample update: guidance on paternity leave", summary: "A demo card about paternity leave days.", why: "Check your contract to see if it gives more than the minimum.", url: "https://jtksm.gov.my/en/services/registration-place-employment/acts-guidelines" },
];
