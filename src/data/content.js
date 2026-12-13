import dims from "./art-dims.json";

const u = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop`;
const local = (name, key = name.replace(/-(paper|ink|red)$/, "")) => ({ src: `/art/${name}.webp`, w: dims[key].w, h: dims[key].h, fit: "contain" });

export const studio = {
  name: "Scar & Stories",
  jp: "傷と物語",
  artist: "Sameer",
  handle: "@scarandstories",
  email: "ink@scarandstories.studio",
  phone: "+44 20 7946 0321",
  address: ["Unit 4, 18 Redchurch Street", "Shoreditch, London E2 7DJ"],
  hours: [
    ["Tue – Sat", "12:00 – 20:00"],
    ["Sun – Mon", "Closed · drawing days"],
  ],
  socials: [
    { label: "Instagram", href: "https://instagram.com/scarandstories" },
    { label: "TikTok", href: "https://tiktok.com/@scarandstories" },
    { label: "Email", href: "mailto:ink@scarandstories.studio" },
  ],
};

// CHAPTER 00: one forearm photographed on stencil day and again once healed (Unsplash pair).
export const hero = {
  before: { ...local("hero-before"), alt: "Forearm with a red stencil of a kitsune-masked geisha, crescent moon and flower, before tattooing" },
  after: { ...local("hero-after"), alt: "The same forearm healed: kitsune-masked geisha, crescent moon and flower in black linework and stipple" },
  // floating ink cut-outs for the depth layers (decorative)
  floaters: {
    dragon: local("cut-dragon-paper"),
    koi: local("cut-koi-paper"),
    sun: local("cut-sun-red"),
    compass: local("cut-compass-paper"),
  },
};

// CHAPTER 01: the spiral. Every image here is unique to the gallery.
export const gallery = [
  { id: "koi", title: "Twin Koi, Two Moons", jp: "鯉", style: "Blackwork", placement: "Spine", sessions: "3 sessions", img: local("koi-moons") },
  { id: "sleeve-jp", title: "Peony & Wave Sleeve", jp: "牡丹", style: "Japanese", placement: "Full sleeve", sessions: "7 sessions", img: { src: u("1593989716762-392976e5340f"), fit: "cover" } },
  { id: "tiger", title: "Tiger in the Garden", jp: "虎", style: "Japanese", placement: "Outer arm", sessions: "5 sessions", img: { src: u("1610942933193-8fafd0973f6d"), fit: "cover" } },
  { id: "compass", title: "The Long Road North", jp: "道", style: "Fine Line", placement: "Forearm", sessions: "2 sessions", img: local("compass-path") },
  { id: "flash-arms", title: "Old Flash, Both Arms", jp: "札", style: "Neo Traditional", placement: "Arms & chest", sessions: "Ongoing", img: { src: u("1759247943688-5d47a84dd615"), fit: "cover" } },
  { id: "back", title: "Ship of the Dead", jp: "船", style: "Blackwork", placement: "Back piece", sessions: "11 sessions", img: { src: u("1759247943094-38c725526a5d"), fit: "cover" } },
  { id: "session", title: "Session Four", jp: "途中", style: "Japanese", placement: "Half sleeve", sessions: "In progress", img: { src: u("1568515045052-f9a854d70bfd"), fit: "cover" } },
  { id: "ryu-lines", title: "Ryū, Lining Day", jp: "龍", style: "Japanese", placement: "Forearm", sessions: "4 sessions", img: { src: u("1597852075234-fd721ac361d3"), fit: "cover" } },
  { id: "skull", title: "Hard Work, Short Life", jp: "骨", style: "Neo Traditional", placement: "Elbow", sessions: "1 session", img: { src: u("1543244128-30d70d41e2a9"), fit: "cover" } },
  { id: "blackwork-arm", title: "Smoke & Script", jp: "煙", style: "Blackwork", placement: "Forearm", sessions: "2 sessions", img: { src: u("1565058379802-bbe93b2f703a"), fit: "cover" } },
  { id: "wrist", title: "Laurel & a Line", jp: "線", style: "Fine Line", placement: "Wrist", sessions: "1 session", img: { src: u("1542727365-19732a80dcfd"), fit: "cover" } },
  { id: "dreamcatcher", title: "Feathers & Petals", jp: "羽", style: "Neo Traditional", placement: "Thigh", sessions: "4 sessions", img: { src: u("1775565928016-140246e5c1bb"), fit: "cover" } },
  { id: "sleeve-soft", title: "Faded Garden", jp: "庭", style: "Realism", placement: "Full sleeve", sessions: "6 sessions", img: { src: u("1758387684010-5aaff8bb9a85"), fit: "cover" } },
];

// CHAPTER 02: the artist. Stock photography of the studio's kind of work; captions never
// claim the people pictured are Sameer.
export const artist = {
  name: "Sameer",
  jp: "サミール",
  since: "2014",
  portrait: { src: u("1775135981378-4e7c1767436d"), alt: "Black and white photo of a tattoo artist working on a client's arm in a studio lined with framed flash" },
  working: { src: u("1552627019-947c3789ffb5"), alt: "Close-up of an artist in a cap tattooing linework on an arm" },
  flash: { src: u("1769485016772-c5a4234a6be3"), alt: "Hand-drawn tattoo sketches laid out on a wooden table" },
  lining: { src: u("1564426622559-5af68da63b96"), alt: "Gloved hands lining a face design over a fresh stencil" },
  machine: { src: u("1775134061575-80f4bbd1a189"), alt: "Gloved hand holding a rotary machine over heavy blackwork, in low light" },
  sketch: local("cut-sketch-ink"),
  bio: [
    "Sameer grew up copying manga panels into the margins of school books, then spent four years apprenticed in a Japanese-style shop learning why a wave has to break the way the muscle moves.",
    "Since 2014 Sameer has drawn every piece from nothing: no flash off the wall, no traced fan art, no repeats. Bold black lines, heavy contrast and a stubborn respect for skin that has to carry the work for fifty years.",
  ],
  quote: "I don't decorate people. I listen until the story has a shape, then I draw the shape so it moves when you do.",
  facts: [
    ["Years tattooing", "12"],
    ["Pieces drawn, never repeated", "1,400+"],
    ["Waiting list", "6–8 weeks"],
  ],
  process: [
    ["01", "Talk", "You bring the story, references, scars, placement. I ask too many questions."],
    ["02", "Draw", "Pencil first, by hand. One redraw is included, more if it needs it."],
    ["03", "Stencil", "We fit the design to the body standing, sitting, moving, until it sits right."],
    ["04", "Ink", "Long sessions, steady hands, breaks when you need them. Aftercare in writing."],
  ],
};

export const finale = {
  img: { src: u("1659693707379-f7b696d92011"), fit: "cover" },
  alt: "Arm with a red koi and peony sleeve resting against a white T-shirt, brick wall behind",
};

// CHAPTER 03: the styles
export const styles = [
  {
    id: "japanese", n: "01", name: "Japanese / Irezumi", jp: "和彫り", romaji: "wabori",
    line: "Big, slow, full of weather. Dragons, koi, sakura and the wind between them, built to flow with the body.",
    img: { ...local("samurai-sakura"), fit: "cover" }, alt: "Samurai beneath a pagoda and torii gate with red cherry blossom",
  },
  {
    id: "blackwork", n: "02", name: "Blackwork", jp: "墨", romaji: "sumi",
    line: "Solid black, negative space and stipple. Heavy ink that stays loud for decades.",
    img: local("hourglass-scorpion"), alt: "Hourglass spilling sand into a scorpion, heavy black ink",
  },
  {
    id: "fineline", n: "03", name: "Fine Line", jp: "細線", romaji: "saisen",
    line: "Single-needle detail for small, quiet pieces: botanicals, script, the things you don't announce.",
    img: local("peony"), alt: "Three peonies in delicate single-needle linework",
  },
  {
    id: "realism", n: "04", name: "Realism", jp: "写実", romaji: "shajitsu",
    line: "Soft-shaded black and grey with depth you want to touch. Portraits, animals, faces with weight.",
    img: local("tiger-geisha"), alt: "Realistic tiger face split by brush strokes above a kneeling geisha with katana",
  },
  {
    id: "neotrad", n: "05", name: "Neo Traditional", jp: "新伝統", romaji: "shin dentō",
    line: "Bold outlines and a saturated palette. Old-school flash rebuilt with more drawing in it.",
    img: { src: u("1601848714157-d845bb5c11ff"), fit: "cover" }, alt: "Leg and arm covered in colourful traditional tattoos: snake, rose, swallow",
  },
  {
    id: "manga", n: "06", name: "Anime / Manga", jp: "漫画", romaji: "manga",
    line: "Panels, speed lines and screentone, translated to skin. Original characters, no traced fan art.",
    img: local("dragon-samurai"), alt: "Red dragon coiling above a samurai and pagoda in black and red manga ink",
  },
  {
    id: "custom", n: "07", name: "Custom", jp: "一点物", romaji: "ittenmono",
    line: "One of one. Bring the story; we draw it from nothing and never tattoo it twice.",
    img: local("archer-verse"), alt: "Archer framed by two bows beneath a radiant sun, with a Sanskrit verse below",
    second: { ...local("archer-chariot"), alt: "Archer on a horse-drawn chariot beneath a black sun" },
  },
];

export const placements = ["Forearm", "Upper arm", "Full sleeve", "Back", "Chest", "Ribs", "Leg", "Hand / neck", "Not sure yet"];
