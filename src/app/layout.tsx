import type { Metadata } from "next";
import "./globals.css";
import { M_PLUS_Rounded_1c } from "next/font/google";
import { UserProvider } from "@/context/Usercontext";


const mplusrounded1c = M_PLUS_Rounded_1c({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nventories",
  description: "Smart Inventory & Stock Management System for Nventories",
  icons: {
    icon: "/images/favicon.png",
    shortcut: "/images/favicon.png",
    apple: "/images/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${mplusrounded1c.className} antialiased bg-white-2`}
        suppressHydrationWarning={true}
      ><UserProvider>
            {children}
        </UserProvider>
      </body>
    </html>
  );
}
