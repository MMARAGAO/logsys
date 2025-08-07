"use client";

import { Navbar } from "@/components/navbar";
import { useNavStore } from "@/store/navZustand";

export default function SistemaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isMenuOpen } = useNavStore();

  return (
    <>
      <Navbar />
      <main
        className={`
          pt-16 transition-all duration-300 ease-in-out
          ${isMenuOpen ? "lg:pl-64" : "lg:pl-0"}
        `}
      >
        {children}
      </main>
    </>
  );
}
