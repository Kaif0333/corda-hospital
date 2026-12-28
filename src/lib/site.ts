// Every hospital-level fact lives here. Replace these with the real hospital's details before launch.
export const site = {
  name: "Corda",
  legalName: "Corda Hospital",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  description:
    "Corda is a 24-hour hospital in Bengaluru with eight specialist departments under one roof. Meet your doctor, see when they are free and book in minutes.",
  phone: { label: "+91 80 5550 0100", href: "tel:+918055500100" },
  emergency: { label: "112", href: "tel:112" },
  email: "hello@corda.example",
  address: ["Corda Hospital", "14 Raintree Avenue", "Bengaluru 560001"],
  hours: { opd: "Mon to Sat, 9 am to 6 pm", visiting: "11 am to 1 pm and 5 pm to 8 pm", emergency: "Open 24 hours, every day" },
};

export const nav = [
  { href: "/departments", label: "Departments" },
  { href: "/doctors", label: "Doctors" },
  { href: "/health-checks", label: "Health checks" },
  { href: "/patients", label: "Patients" },
  { href: "/find-your-way", label: "Find your way" },
];

export const footerNav = [
  { title: "Care", links: [["Departments", "/departments"], ["Doctors", "/doctors"], ["Emergency", "/emergency"], ["Health checks", "/health-checks"], ["Book a visit", "/book"]] },
  { title: "Your visit", links: [["Find your way", "/find-your-way"], ["Patients and visitors", "/patients"], ["Insurance and bills", "/patients#insurance"], ["Your account", "/account"], ["Contact", "/contact"]] },
  { title: "Corda", links: [["About", "/about"], ["Journal", "/journal"], ["Careers", "/careers"], ["Privacy", "/privacy"], ["Terms", "/terms"]] },
] as const;

/** What is on each floor. `band` is where that floor's windows sit in the photograph of the building, in per cent from the top. */
export const floors: { n: number; name: string; what: string; band: [number, number]; depts: string[] }[] = [
  { n: 6, name: "Sixth floor", what: "Operating theatres and recovery", band: [26.4, 32.8], depts: [] },
  { n: 5, name: "Fifth floor", what: "Wards and intensive care", band: [34.4, 40.8], depts: [] },
  { n: 4, name: "Fourth floor", what: "Digestive health, cancer care", band: [42.4, 48.8], depts: ["digestive", "cancer"] },
  { n: 3, name: "Third floor", what: "Brain and spine, bones and joints", band: [50.4, 57], depts: ["brain", "bones"] },
  { n: 2, name: "Second floor", what: "Heart, lungs and sleep", band: [59.2, 66.5], depts: ["heart", "lungs"] },
  { n: 1, name: "First floor", what: "Children, women and maternity", band: [68.4, 75.4], depts: ["children", "women"] },
  { n: 0, name: "Ground floor", what: "Emergency, reception, imaging, pharmacy and the garden", band: [77.5, 92], depts: [] },
];
