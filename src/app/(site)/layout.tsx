import { Toaster } from "sonner";
import { CartProvider } from "@/context/CartContext";
import { CartDrawer } from "@/components/site/CartDrawer";
import { Dock } from "@/components/site/Dock";
import { Embers } from "@/components/site/Embers";
import { Footer } from "@/components/site/Footer";

// Every page but the landing: the glass dock, the rising embers behind the content, the footer and the cart.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <Embers />
      <Dock />
      <main id="main" className="relative z-[1]">{children}</main>
      <div className="relative z-[1]"><Footer /></div>
      <CartDrawer />
      <Toaster theme="dark" position="top-center" toastOptions={{ style: { background: "#1a1a1d", border: "1px solid rgb(255 255 255 / 0.12)", color: "#f3f3f1" } }} />
    </CartProvider>
  );
}
