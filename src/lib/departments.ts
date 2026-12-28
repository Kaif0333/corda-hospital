// The eight departments. Everything the site says about them starts here.
export type DepartmentSlug = "heart" | "brain" | "bones" | "children" | "women" | "cancer" | "digestive" | "lungs";

export type Department = {
  short: string;
  slug: DepartmentSlug;
  name: string;
  photo: string;
  alt: string;
  organ: string; // a cut-out picture of what this department looks after
  organAlt: string;
  floor: number;
  room: string;
  hook: string;
  intro: string;
  treats: string[];
  services: { name: string; text: string }[];
  first: string; // what to bring / what happens first
};

export const departments: Department[] = [
  {
    slug: "heart", short: "Heart", name: "Heart", floor: 2, room: "2A",
    photo: "/media/dept/heart.webp", alt: "A sonographer moves an ultrasound probe over a man's chest while his heart shows on the screen",
    organ: "/media/organ/heart.webp", organAlt: "A human heart, seen from the front, with its coronary arteries",
    hook: "For the muscle that never takes a day off.",
    intro: "Cardiologists and cardiac surgeons work from the same floor, so a scan, an opinion and a plan can happen in one visit instead of three.",
    treats: ["Chest pain and angina", "High blood pressure", "Irregular heartbeat", "Heart failure", "Valve disease", "Breathlessness on exertion"],
    services: [
      { name: "Angiography and stenting", text: "Imaging and treatment of narrowed arteries through a small opening at the wrist." },
      { name: "Echo and stress testing", text: "Moving pictures of your heart at rest and while you walk, read by a cardiologist the same day." },
      { name: "Rhythm clinic", text: "Monitoring, medicines, ablation and pacemakers for hearts that skip, race or pause." },
      { name: "Valve and bypass surgery", text: "Open and keyhole surgery, planned with you by a joint heart team." },
    ],
    first: "Bring any previous ECGs and a list of your medicines. Expect an ECG and a blood pressure check before you see the doctor.",
  },
  {
    slug: "brain", short: "Brain", name: "Brain and spine", floor: 3, room: "3A",
    photo: "/media/dept/brain.webp", alt: "A neurologist asks a young man to follow a raised finger with his eyes, with brain scans on the wall behind",
    organ: "/media/organ/brain.webp", organAlt: "A human brain seen from the side, with the folds of the cortex and the cerebellum below",
    hook: "Careful hands for the most delicate wiring.",
    intro: "Neurologists, spine surgeons and rehabilitation therapists plan your care together, from a first headache diary to life after surgery.",
    treats: ["Migraine and headache", "Stroke recovery", "Epilepsy", "Back pain and slipped disc", "Numbness or weakness", "Memory concerns"],
    services: [
      { name: "MRI and nerve studies", text: "Detailed imaging and nerve testing on the same floor as your consultant." },
      { name: "Stroke unit", text: "A dedicated ward with physiotherapy starting as early as it is safe." },
      { name: "Spine clinic", text: "Most back pain improves without surgery. We start there." },
      { name: "Brain and spine surgery", text: "Image-guided surgery for tumours, bleeds and trapped nerves." },
    ],
    first: "Write down when symptoms start, how long they last and what helps. That diary is often as useful as a scan.",
  },
  {
    slug: "bones", short: "Bones", name: "Bones and joints", floor: 3, room: "3B",
    photo: "/media/dept/bones.webp", alt: "A physiotherapist kneels beside a woman taking her first steps between parallel bars after knee surgery",
    organ: "/media/organ/knee.webp", organAlt: "The bones of a knee, with smooth cartilage where they meet",
    hook: "Back on your feet, at your own pace.",
    intro: "Fractures, worn joints and sports injuries, treated by surgeons and physiotherapists who share one gym and one set of notes.",
    treats: ["Knee and hip pain", "Fractures", "Sports injuries", "Arthritis", "Shoulder stiffness", "Osteoporosis"],
    services: [
      { name: "Joint replacement", text: "Knee, hip and shoulder replacement, with walking usually started within a day." },
      { name: "Keyhole joint surgery", text: "Repairs to ligaments and cartilage through small openings." },
      { name: "Fracture clinic", text: "X-ray, cast and follow-up plan in one appointment." },
      { name: "Physiotherapy gym", text: "One-to-one sessions with a plan you can also follow at home." },
    ],
    first: "Wear loose clothing and the shoes you walk in most. We will watch you move before we talk about scans.",
  },
  {
    slug: "children", short: "Children", name: "Children", floor: 1, room: "1A",
    photo: "/media/dept/children.webp", alt: "A paediatrician listens to a toy giraffe's heart while a small girl on her father's lap watches and smiles",
    organ: "/media/organ/giraffe.webp", organAlt: "A worn wooden toy giraffe with a stethoscope around its neck",
    hook: "Small patients. Big say in what happens.",
    intro: "A floor built for people under 120 centimetres. Children see the instruments first, ask questions first, and parents stay the whole time.",
    treats: ["Fever and infections", "Asthma and allergies", "Vaccination", "Growth and nutrition", "Newborn care", "Behaviour and learning"],
    services: [
      { name: "Vaccination clinic", text: "Every scheduled vaccine, with a reminder sent before the next one is due." },
      { name: "Newborn intensive care", text: "Round-the-clock care for early and unwell babies, with space for parents to stay." },
      { name: "Allergy and asthma", text: "Testing, inhaler training and a written plan for home and school." },
      { name: "Child development", text: "Speech, movement and learning support under one roof." },
    ],
    first: "Bring the vaccination record and one favourite toy. The toy gets examined first.",
  },
  {
    slug: "women", short: "Women", name: "Women and maternity", floor: 1, room: "1B",
    photo: "/media/dept/women.webp", alt: "A new mother holds her sleeping baby in a hospital bed, with her partner and a nurse beside her",
    organ: "/media/organ/uterus.webp", organAlt: "The uterus, with the ovaries and fallopian tubes on either side",
    hook: "From first period to long after the last.",
    intro: "Gynaecology, pregnancy and birth with continuity: the doctor you meet at your first scan is the one who follows you through.",
    treats: ["Pregnancy and birth", "Painful or irregular periods", "PCOS", "Endometriosis", "Fertility", "Menopause"],
    services: [
      { name: "Pregnancy care", text: "Scans, blood tests and classes, planned out from your first visit." },
      { name: "Birthing suites", text: "Private rooms with a birthing pool, and an operating theatre next door if you need it." },
      { name: "Keyhole gynaecology", text: "Treatment of fibroids, cysts and endometriosis with shorter recovery." },
      { name: "Menopause clinic", text: "Time to talk through symptoms, options and long-term health." },
    ],
    first: "Note the first day of your last period and any scans so far. You can ask for a female doctor and a chaperone at any time.",
  },
  {
    slug: "cancer", short: "Cancer", name: "Cancer care", floor: 4, room: "4B",
    photo: "/media/dept/cancer.webp", alt: "A woman in a headscarf laughs with her daughter during a treatment session by a garden window",
    organ: "/media/organ/cell.webp", organAlt: "Immune cells gathering around a cancer cell, enlarged thousands of times",
    hook: "One team, one plan, nobody left guessing.",
    intro: "Every plan is reviewed by a board of surgeons, oncologists and radiologists before treatment starts. One named nurse stays with you throughout.",
    treats: ["Breast cancer", "Lung cancer", "Bowel cancer", "Blood cancers", "Prostate cancer", "Second opinions"],
    services: [
      { name: "Tumour board review", text: "Specialists from each field agree your plan together, in writing." },
      { name: "Day-treatment lounge", text: "Chemotherapy and immunotherapy in reclining chairs facing the garden." },
      { name: "Screening", text: "Mammograms, colonoscopy and lung screening for people at higher risk." },
      { name: "Support and recovery", text: "Counselling, nutrition and pain care alongside treatment, for families as well." },
    ],
    first: "Bring reports, slides and scans if you have them. Bring a person too; two pairs of ears help.",
  },
  {
    slug: "digestive", short: "Digestive", name: "Digestive health", floor: 4, room: "4A",
    photo: "/media/dept/digestive.webp", alt: "A gastroenterologist in a green gown watches a monitor during an endoscopy",
    organ: "/media/organ/gut.webp", organAlt: "The stomach, liver and intestines",
    hook: "Trust your gut. We will check it too.",
    intro: "Stomach, bowel and liver problems are common and rarely discussed. Here they are ordinary conversation.",
    treats: ["Acidity and reflux", "Stomach pain", "Bloating and IBS", "Liver and gallbladder", "Bleeding or a change in habit", "Hernia"],
    services: [
      { name: "Endoscopy and colonoscopy", text: "Gentle sedation, a recovery bay with a window, and results explained before you leave." },
      { name: "Liver clinic", text: "Scans and blood tests for fatty liver, hepatitis and jaundice." },
      { name: "Gallbladder and hernia surgery", text: "Keyhole surgery, usually with one night in hospital or none." },
      { name: "Nutrition", text: "Dietitians who plan around what you actually eat." },
    ],
    first: "Avoid a heavy meal for four hours before your visit in case a scan is needed. Water is fine.",
  },
  {
    slug: "lungs", short: "Lungs", name: "Lungs and sleep", floor: 2, room: "2B",
    photo: "/media/dept/lungs.webp", alt: "A boy blows hard into a breathing test while the technician beside him urges him on",
    organ: "/media/organ/lungs.webp", organAlt: "A pair of human lungs with the windpipe between them",
    hook: "Breathe in. We will take it from there.",
    intro: "From a cough that will not leave to snoring that shakes the walls, tested in a lung lab where most results are ready within the hour.",
    treats: ["Asthma", "Long-lasting cough", "COPD", "Snoring and sleep apnoea", "Pneumonia and TB", "Breathlessness"],
    services: [
      { name: "Lung function lab", text: "Breathing tests that show how much air you move and how easily." },
      { name: "Sleep studies", text: "An overnight test in a quiet room here, or with a kit in your own bed." },
      { name: "Bronchoscopy", text: "A fine camera to look inside the airways and take samples if needed." },
      { name: "Stop-smoking clinic", text: "Medicines, counselling and no lectures." },
    ],
    first: "Bring your inhalers. Many people are never shown how to use them, so we start there.",
  },
];

export const departmentBySlug = (slug: string) => departments.find((d) => d.slug === slug);
