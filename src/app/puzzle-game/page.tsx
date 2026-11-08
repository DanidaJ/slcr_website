import type { Metadata } from "next";
import HomePage from "@/components/home/HomePage";

const TITLE = "Röntgen Portrait Puzzle — Sri Lanka College of Radiologists";
const DESCRIPTION =
  "Piece together Wilhelm Conrad Röntgen, who discovered X-rays in 1895, and race for the fastest time.";

// The page is the home page with the puzzle open, so the canonical stays "/".
// openGraph/twitter replace the root's wholesale, hence the repeated image.
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    url: "/puzzle-game",
    siteName: "Sri Lanka College of Radiologists",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/images/og-default.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/images/og-default.png"],
  },
};

export const dynamic = "force-dynamic";

/** Shareable link — the home page with the puzzle already open. */
export default function PuzzleGamePage() {
  return <HomePage openPuzzle />;
}
