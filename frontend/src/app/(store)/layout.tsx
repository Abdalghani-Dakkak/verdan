import { Suspense } from "react";
import { CartDrawer } from "@/components/store/CartDrawer";
import { FloatingContact } from "@/components/store/FloatingContact";
import { Footer } from "@/components/store/Footer";
import { AnnouncementBar, Header } from "@/components/store/Header";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AnnouncementBar />
      <Suspense fallback={<div className="h-20" />}>
        <Header />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingContact />
    </>
  );
}
