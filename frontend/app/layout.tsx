import { GeistSans } from "geist/font/sans";
import "./style.css";
export const metadata = {
  title: "OncoLens AI — Oncology intelligence",
  description: "Explore explainable breast cancer research on public samples.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{"--cell-art": "url("+(process.env.NEXT_PUBLIC_BASE_PATH||"")+"/cell.webp)"} as React.CSSProperties} className={GeistSans.className}>{children}</body>
    </html>
  );
}
