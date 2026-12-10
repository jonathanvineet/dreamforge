import { Toaster } from "sonner";
import { CartProvider } from "@/context/CartContext";
import { CartDrawer } from "@/components/site/CartDrawer";
import { Dock } from "@/components/site/Dock";
import { DotField } from "@/components/site/DotField";
import { Footer } from "@/components/site/Footer";

// Every page: the dock, the dot field that carries the landing's journey on (not drawn on the landing itself), the footer and the cart.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <DotField />
      <Dock />
      <main id="main" className="relative z-[1]">{children}</main>
      <div className="relative z-[1]"><Footer /></div>
      <CartDrawer />
      <Toaster position="top-center" toastOptions={{ style: { background: "var(--raised)", border: "1px solid var(--line-strong)", color: "var(--ink)" } }} />
    </CartProvider>
  );
}
