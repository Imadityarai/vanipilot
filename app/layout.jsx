import "./styles.css";

export const metadata = {
  title: "VaniPilot | Your phone, by voice",
  description: "A voice-first Android simulator for everyday tasks in India.",
  icons: { icon: "/mark.svg" },
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
