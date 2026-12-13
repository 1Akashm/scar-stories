import { Anton, Noto_Serif_JP, Space_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });
const notoJp = Noto_Serif_JP({ weight: ["500", "900"], subsets: ["latin"], variable: "--font-noto-jp", display: "swap", preload: false });
const spaceMono = Space_Mono({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-space-mono", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });

export const metadata = {
  title: "Sameer · Art on Skin | Scar & Stories tattoo studio, Shoreditch",
  description:
    "Scar & Stories (傷と物語) is a by-appointment tattoo studio in Shoreditch, London. Japanese, blackwork, fine line, realism, neo traditional, anime/manga and fully custom work by resident artist Sameer.",
  openGraph: { title: "Sameer · Art on Skin", description: "Manga-inspired tattoo work by Sameer at Scar & Stories. Let's make it permanent." },
};

export const viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
};

// Adds .js-motion before first paint so [data-reveal] elements can start hidden
// without flashing; skipped entirely for reduced-motion users.
const motionFlag = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('js-motion')}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${anton.variable} ${notoJp.variable} ${spaceMono.variable} ${grotesk.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionFlag }} />
      </head>
      <body>
        {children}
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}
