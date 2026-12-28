import type { DepartmentSlug } from "./departments";

/** `glow` warms one spot of the figure: x, y, z and radius in metres. It shows on both sides of the body unless `one` is set. */
export type Symptom = { text: string; to: DepartmentSlug | "emergency"; glow?: [number, number, number, number]; one?: true };
export type Region = { id: string; label: string; at: [number, number, number]; near: number; show: "organs" | "bones"; symptoms: Symptom[] };
// Positions are in the figure's own space, in metres (y up, facing +z). `near` is how closely the camera looks.
export const regions: Region[] = [
  { id: "head", label: "Head", at: [0, 1.53, 0.08], near: 0.62, show: "organs", symptoms: [
    { text: "Headaches that keep coming back", to: "brain" }, { text: "Dizziness or numbness", to: "brain" }, { text: "Trouble sleeping or loud snoring", to: "lungs" }, { text: "Drooping face or slurred speech", to: "emergency" } ] },
  { id: "chest", label: "Chest", at: [0.02, 1.2, 0.12], near: 0.72, show: "organs", symptoms: [
    { text: "Tightness when I climb stairs", to: "heart" }, { text: "A racing or skipping heartbeat", to: "heart" }, { text: "A cough that will not leave", to: "lungs" }, { text: "Crushing chest pain right now", to: "emergency" } ] },
  { id: "tummy", label: "Tummy", at: [0, 0.98, 0.12], near: 0.72, show: "organs", symptoms: [
    { text: "Burning after meals", to: "digestive" }, { text: "Bloating or a change in habit", to: "digestive" }, { text: "Period pain or pregnancy", to: "women", glow: [0, 0.87, 0.1, 0.1] }, { text: "Severe pain with fever", to: "emergency" } ] },
  { id: "back", label: "Back", at: [0, 1.12, -0.02], near: 0.85, show: "bones", symptoms: [
    { text: "Lower back pain", to: "brain", glow: [0, 1.0, 0.04, 0.12] }, { text: "Pain shooting down one leg", to: "brain", glow: [0.1, 0.7, 0.06, 0.24], one: true }, { text: "Stiff neck or shoulders", to: "bones", glow: [0.05, 1.38, 0.04, 0.16] }, { text: "Cannot feel or move my legs", to: "emergency", glow: [0.09, 0.5, 0.08, 0.5] } ] },
  { id: "joints", label: "Hips and knees", at: [0, 0.6, 0.08], near: 1.0, show: "bones", symptoms: [
    { text: "Knees that hurt on stairs", to: "bones", glow: [0.1, 0.46, 0.11, 0.1] }, { text: "A sports injury", to: "bones", glow: [0.1, 0.46, 0.11, 0.13], one: true }, { text: "Swollen, stiff joints", to: "bones", glow: [0.1, 0.66, 0.09, 0.34] }, { text: "Cannot stand after a fall", to: "emergency", glow: [0.1, 0.86, 0.09, 0.14], one: true } ] },
  { id: "all", label: "Anywhere", at: [0, 0.8, 0.1], near: 1.9, show: "organs", symptoms: [
    { text: "A new lump that worries me", to: "cancer" }, { text: "It is my child who is unwell", to: "children" }, { text: "A second opinion on a diagnosis", to: "cancer" }, { text: "Bleeding that will not stop", to: "emergency" } ] },
];

// Sample prices for the demonstration site.
export const packages = [
  { slug: "first-look", name: "First look", price: 2400, time: "90 minutes", for: "Adults under 35 with no symptoms", includes: ["Blood count, sugar and cholesterol", "Kidney and liver function", "Blood pressure, height and weight", "ECG", "15 minutes with a doctor"] },
  { slug: "full-circle", name: "Full circle", price: 5800, time: "3 hours", for: "Adults from 35 to 55", includes: ["Everything in First look", "Thyroid, vitamin D and B12", "Echo or treadmill test", "Abdominal ultrasound", "Eye and dental check", "30 minutes with a doctor"], pick: true },
  { slug: "long-view", name: "Long view", price: 9600, time: "One day, lunch included", for: "Adults over 55, or with a family history", includes: ["Everything in Full circle", "Bone density scan", "Lung function test", "Cancer screening suited to you", "Memory and balance check", "A written plan for the year ahead"] },
];

export const faqs: { group: string; id: string; items: [string, string][] }[] = [
  { group: "Before you come", id: "before", items: [
    ["Do I need a referral?", "No. You can book any department directly. If another doctor has written a referral or ordered tests, bring them along."],
    ["What should I bring?", "A photo ID, your insurance card if you have one, a list of your medicines and any earlier reports. Photos of reports on your phone are fine."],
    ["Can I have a video visit?", "Yes, for follow-ups and many first conversations. Choose Video when you book. If the doctor needs to examine you, we will move you to an in-person visit."],
    ["How do I change or cancel?", "Open your account, or use your booking reference and phone number on the account page. To move a visit, cancel it and book a new time. Cancelling is free up to the start of your visit."] ] },
  { group: "Insurance and bills", id: "insurance", items: [
    ["Do you offer cashless treatment?", "Cashless treatment depends on your insurer and policy. Send your policy details to the insurance desk before a planned admission and we will confirm what is covered in writing."],
    ["Will I know the cost beforehand?", "Yes. For planned treatment you get a written estimate with a range, what is included and what could change it. If anything changes, we tell you before we go ahead."],
    ["How can I pay?", "UPI, cards, net banking or cash at any billing desk. Bills are itemised. If a line does not make sense, ask, and someone will go through it with you."] ] },
  { group: "Staying with us", id: "staying", items: [
    ["When can people visit?", "11 am to 1 pm and 5 pm to 8 pm on most wards. Parents can stay with children at any time. Intensive care has shorter visits, agreed with the nurse in charge."],
    ["Can someone stay overnight with me?", "One person can stay in private and shared rooms. There is a fold-out bed, a shower and a kitchen on each floor."],
    ["What about food?", "Meals are vegetarian by default, with other options on request. Tell us about allergies, fasting or religious needs when you are admitted."] ] },
  { group: "Your rights", id: "rights", items: [
    ["Can I ask for a second opinion?", "Always, from inside or outside Corda. We will share your scans and notes with whoever you choose."],
    ["Can I see my records?", "Yes. Ask at the front desk with a photo ID and we will prepare a copy for you."],
    ["What if something goes wrong or I am unhappy?", "Tell the nurse in charge, or write to us from the contact page and choose Feedback or complaint. A named person will reply and stay with it until it is settled."] ] },
];

export const roles = [
  { slug: "staff-nurse-icu", title: "Staff nurse, intensive care", team: "Nursing", type: "Full time, rotating shifts", text: "Two patients per nurse, a mentor for your first six months and self-rostering once you are settled." },
  { slug: "physiotherapist", title: "Physiotherapist", team: "Bones and joints", type: "Full time, days", text: "Work in the gym and on the ward with the same patients, from first steps after surgery to discharge." },
  { slug: "patient-guide", title: "Patient guide", team: "Front of house", type: "Part time, mornings", text: "You are the first face people see. You walk with anyone who would rather not find the way alone." },
  { slug: "radiographer", title: "Radiographer, MRI", team: "Imaging", type: "Full time, days and some evenings", text: "Run two scanners with a team that takes the time to explain every noise the machine makes." },
];

export type Article = { slug: string; title: string; dek: string; dept: DepartmentSlug; minutes: number; date: string; image: string; alt: string; author: string; body: { h?: string; p: string }[] };
export const articles: Article[] = [
  { slug: "inside-an-mri-scan", title: "Forty minutes inside an MRI scanner", dek: "It is loud, it is narrow and it does not hurt. What the machine is doing while you lie still.", dept: "brain", minutes: 4, date: "2026-11-18", image: "/media/photo/mri.webp", alt: "Seen through the control room window, a radiographer settles a patient on the bed of an MRI scanner", author: "Imaging team", body: [
    { p: "Most people who are nervous about an MRI are nervous about the wrong thing. There is no radiation, nothing touches you and nothing hurts. The hard part is lying still in a small space with a lot of noise, and that part we can help with." },
    { h: "Why it knocks and buzzes", p: "The scanner is a very strong magnet with smaller magnets inside it that switch on and off many times a second. Each switch makes the metal flex slightly, and you hear it as a knock. A run of fast knocking simply means the scanner is taking pictures." },
    { h: "Why you have to keep still", p: "Each picture takes a few minutes to build. If you move, it blurs, and we have to start that one again. Itches are allowed between pictures. We will tell you when." },
    { h: "What helps", p: "Ask for the headphones and choose the music. Close your eyes before the bed slides in, not after. You will have a call button in your hand the whole time, and if you press it we stop and bring you out." },
    { h: "Tell us before you come", p: "Pacemakers, some implants, metal fragments in the eye and early pregnancy all matter. Many are fine, but we need to know in advance so that we can check." } ] },
  { slug: "chest-pain-what-to-do", title: "Chest pain: when to call, when to book", dek: "Some chest pain can wait for an appointment. Some cannot wait at all. Here is how to tell.", dept: "heart", minutes: 4, date: "2026-10-30", image: "/media/dept/heart.webp", alt: "A sonographer scans a man's heart while he lies on his side", author: "Heart department", body: [
    { h: "Call 112 now if", p: "The pain is heavy, tight or crushing and lasts more than a few minutes. It spreads to your arm, neck, jaw or back. You are sweating, sick, faint or short of breath. Do not drive yourself, and do not wait to see if it passes." },
    { h: "Book a visit soon if", p: "You feel tightness when you climb stairs or hurry, and it settles when you rest. This pattern can mean the heart is short of blood during effort, and it deserves a proper look within days." },
    { h: "Women often feel it differently", p: "Heart attacks can show up as breathlessness, unusual tiredness, nausea or an ache in the back or jaw, without dramatic chest pain. If something feels very wrong, treat it as urgent." },
    { p: "This article is general information. It cannot tell you what is causing your pain. If you are unsure, treat it as an emergency." } ] },
  { slug: "first-hospital-visit-with-a-child", title: "Your child's first hospital visit", dek: "What to say, what to pack and why the giraffe goes first.", dept: "children", minutes: 3, date: "2026-10-09", image: "/media/dept/children.webp", alt: "A paediatrician listens to a toy giraffe's heart while a small girl watches", author: "Children's department", body: [
    { h: "Tell the truth, in small words", p: "Say what will happen in the order it will happen. If something might sting, say so, and say how long it lasts. Children cope with a short sting better than with a surprise." },
    { h: "Give them a job", p: "Holding the plaster, counting to five, choosing which arm. A small choice makes a big difference to how in control a child feels." },
    { h: "Bring a stand-in", p: "Pack a favourite toy. Our doctors will examine it first, listen to its heart and write down its name. By the time it is your child's turn, they have seen how it goes." } ] },
  { slug: "sleep-better-this-week", title: "Seven nights to better sleep", dek: "Small changes a sleep doctor would actually suggest, one evening at a time.", dept: "lungs", minutes: 5, date: "2026-09-21", image: "/media/photo/garden.webp", alt: "A grandmother and her grandson look at a phone together under a tree in the hospital garden", author: "Lungs and sleep department", body: [
    { h: "Start with the morning", p: "Get up at the same time every day this week, weekends included. It is the strongest signal your body clock gets. Then find daylight within an hour of waking." },
    { h: "Move caffeine earlier", p: "Make lunchtime your last coffee or strong tea. Caffeine can still be working eight hours later, even if you fall asleep easily." },
    { h: "If you cannot sleep, get up", p: "After about twenty minutes, leave the bed and do something quiet in low light. Go back when you feel sleepy. It teaches your brain that bed is for sleeping." },
    { h: "When to see someone", p: "Loud snoring, gasping at night, or falling asleep during the day are worth a visit. These can be signs of sleep apnoea, which is common and very treatable." } ] },
];
