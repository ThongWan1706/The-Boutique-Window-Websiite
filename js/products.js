
const IMG = "images/instruments/";

const DEFAULT_PRODUCTS = [
  {
    id: "p1",
    name: "Acoustic Guitar",
    category: "Strings",
    price: 299.0, // Swee Lee: Fender CD-60 Dreadnought V3 DS — https://www.sweelee.com.sg/products/fender-cd-60-dreadnought-v3-ds-acoustic-guitar-walnut-fb-natural
    image: IMG + "AccousticGuitarBeige.png",
    variants: [
      { name: "Natural", swatch: "#b07a4a", image: IMG + "AccousticGuitarBeige.png" },
      { name: "Black", swatch: "#2a2a2e", image: IMG + "AccousticGuitarBlack.png" },
      { name: "Red", swatch: "#b3322f", image: IMG + "AccousticGuitarRed.png" }
    ],
    description: "Warm, full-bodied dreadnought acoustic guitar. Great for beginners and campfire sessions alike. Comes with a floor stand.",
    featured: true
  },
  {
    id: "p2",
    name: "T-Style Electric Guitar",
    category: "Strings",
    price: 399.0, // Swee Lee: Squier Affinity Series Telecaster — https://www.sweelee.com.sg/products/squier-affinity-series-telecaster-electric-guitar-maple-fb-butterscotch-blonde
    image: IMG + "ElectricGuitarTeleCasterBlack.png",
    variants: [
      { name: "Black", swatch: "#2a2a2e", image: IMG + "ElectricGuitarTeleCasterBlack.png" },
      { name: "Red", swatch: "#b3322f", image: IMG + "ElectricGuitarTeleCasterRed.png" },
      { name: "White", swatch: "#f2f0ea", image: IMG + "ElectricGuitarTeleCasterWhite.png" }
    ],
    description: "Classic single-cut electric guitar with a bright, twangy tone — at home in country, rock and indie.",
    featured: true
  },
  {
    id: "p9",
    name: "Bass Guitar",
    category: "Strings",
    price: 329.0, // Swee Lee: Squier Sonic Precision Bass — https://www.sweelee.com.sg/products/squier-sonic-precision-bass-guitar-w-white-pickguard-maple-fb-2-color-sunburst
    image: IMG + "GuitarFirebirdRed.png",
    variants: [
      { name: "Red", swatch: "#b3322f", image: IMG + "GuitarFirebirdRed.png" },
      { name: "Black", swatch: "#2a2a2e", image: IMG + "GuitarFirebirdBlack.png" },
      { name: "Natural", swatch: "#c9a57a", image: IMG + "GuitarFirebirdBeige.png" }
    ],
    description: "Four-string electric bass with an offset body and a deep, punchy low end.",
    featured: false
  },
  {
    id: "p3",
    name: "Violin",
    category: "Strings",
    price: 189.0, // Estimate: not sold by Swee Lee (no listing found)
    image: IMG + "Violin.png",
    description: "Full-size violin outfit including bow, rosin and a lightweight case.",
    featured: false
  },
  {
    id: "p10",
    name: "Cello",
    category: "Strings",
    price: 799.0, // Estimate: not sold by Swee Lee (no listing found)
    image: IMG + "Cello.png",
    description: "Full-size cello with a rich, resonant voice. Includes bow and padded gig bag.",
    featured: false
  },
  {
    id: "p11",
    name: "Grand Piano",
    category: "Keys",
    price: 4799.0, // Swee Lee: Roland GP-3 Baby Grand Digital Piano — https://www.sweelee.com.sg/products/roland-gp-3-baby-grand-digital-piano-polished-ebony
    image: IMG + "BlackPiano.png",
    variants: [
      { name: "Black", swatch: "#2a2a2e", image: IMG + "BlackPiano.png" },
      { name: "White", swatch: "#f2f0ea", image: IMG + "WhitePiano.png" }
    ],
    description: "A digital baby grand with a polished cabinet, realistic piano sound and weighted keys. White-glove delivery included.",
    featured: true
  },
  {
    id: "p4",
    name: "Synthesizer Keyboard",
    category: "Keys",
    price: 849.0, // Swee Lee: Roland XPS-10X 61-key synthesizer — https://www.sweelee.com.sg/products/roland-xps-10x-bk-synthesizer-black
    image: IMG + "ElectronicPiano.png",
    description: "61-key synthesizer with hundreds of sounds, a colour screen and pads. Stand shown for display.",
    featured: false
  },
  {
    id: "p5",
    name: "Drum Kit",
    category: "Percussion",
    price: 1069.0, // Swee Lee: TAMA Stagestar 5-piece kit w/ hardware, throne & cymbals — https://www.sweelee.com.sg/products/tama-st52h6c-bns-stagestar-5-piece-drum-kit-w-hardware-throne-cymbals-black-night-sparkle
    image: IMG + "Drums_Black.png",
    variants: [
      { name: "Black", swatch: "#2a2a2e", image: IMG + "Drums_Black.png" },
      { name: "Dark Brown", swatch: "#5a3a26", image: IMG + "Drums_DarkBrown.png" },
      { name: "Red", swatch: "#b3322f", image: IMG + "Drums_Red.png" }
    ],
    description: "Five-piece drum kit with cymbals, hardware and throne. Ready to rock.",
    featured: true
  },
  {
    id: "p6",
    name: "Saxophone",
    category: "Wind",
    price: 459.0, // Estimate: not sold by Swee Lee (no listing found)
    image: IMG + "Saxaphone.png",
    description: "Alto saxophone with a bright, expressive tone. Includes mouthpiece and case.",
    featured: false
  },
  {
    id: "p7",
    name: "Trumpet",
    category: "Wind",
    price: 279.0, // Estimate: not sold by Swee Lee (no listing found)
    image: IMG + "Trumpet.png",
    description: "Lacquered Bb trumpet with smooth valves — ideal for school bands.",
    featured: false
  },
  {
    id: "p12",
    name: "Studio Microphone & Stand",
    category: "Audio",
    price: 278.0, // Swee Lee: Audio-Technica AT2020 ($129) https://www.sweelee.com.sg/products/audio-technica-at2020-cardioid-condenser-microphone + K&M 252 mic stand ($149) https://www.sweelee.com.sg/products/kandm-252-microphone-stand-black
    image: IMG + "MicrophoneA.png",
    description: "Large-diaphragm condenser mic with shock mount and pop filter, on a sturdy round-base stand.",
    featured: false
  },
  {
    id: "p13",
    name: "Boom Mic Stand",
    category: "Audio",
    price: 99.0, // Swee Lee: TAMA MS205BK boom mic stand — https://www.sweelee.com.sg/products/tama-ms205bk-standard-series-boom-microphone-stand
    image: IMG + "MicrophoneB.png",
    description: "Tripod boom stand with an adjustable arm — sturdy enough for vocals, guitar amps and drums. Microphone not included.",
    featured: false
  },
  {
    id: "p14",
    name: "PA Speaker",
    category: "Audio",
    price: 869.0, // Swee Lee: Turbosound iQ12 powered speaker — https://www.sweelee.com.sg/products/turbosound-iq12-2500w-12-inch-powered-speaker
    image: IMG + "Speaker.png",
    description: "Powered 2-way PA speaker with dual woofers. Loud and clear for gigs, rehearsals and events.",
    featured: false
  },
  {
    id: "p15",
    name: "Music Stand",
    category: "Accessories",
    price: 35.0, // Swee Lee: koda plus Music Stand ONE — https://www.sweelee.com.sg/products/koda-plus-music-stand-one
    image: IMG + "NoteStand.png",
    description: "Sturdy, height-adjustable folding music stand with a wide desk.",
    featured: false
  }
];

/*
 * Promo codes.
 *  type: "percent" -> value is % off the subtotal
 *  type: "fixed"   -> value is $ off the subtotal
 *  type: "shipping"-> free shipping
 *  minSpend: subtotal needed before the code works
 *  membersOnly: true -> customer must be signed in to use it
 */
const PROMO_CODES = {
  MEMBER15: { type: "percent", value: 15, minSpend: 0, label: "15% off for members", membersOnly: true },
  WELCOME10: { type: "percent", value: 10, minSpend: 0, label: "10% off your order" },
  MUSIC20: { type: "percent", value: 20, minSpend: 300, label: "20% off orders $300+" },
  SAVE50: { type: "fixed", value: 50, minSpend: 400, label: "$50 off orders $400+" },
  FREESHIP: { type: "shipping", value: 0, minSpend: 0, label: "Free shipping" }
};

const SHIPPING_FEE = 15;
const FREE_SHIPPING_OVER = 500;
const MEMBERS_FREE_SHIPPING = true; // signed-in members always get free shipping
const TAX_RATE = 0.09; // 9% GST
