import Link from "next/link";
import { CartProvider } from "@/context/CartContext";
import { Dock } from "@/components/site/Dock";
import { Footer } from "@/components/site/Footer";
import { Arrow, Eyebrow } from "@/components/site/ui";

export default function NotFound() {
  return (
    <CartProvider>
      <Dock />
      <main id="main" className="relative grid min-h-[80svh] place-items-center overflow-hidden px-[var(--gut)] py-32">
        <div className="glow left-1/2 top-1/2 h-[480px] w-[760px] -translate-x-1/2 -translate-y-1/2 opacity-50" />
        <div className="enter relative grid max-w-[720px] justify-items-center gap-6 text-center">
          <Eyebrow>404</Eyebrow>
          <h1 className="h1">This page isn't on the workbench.</h1>
          <p className="lead">The link may be old, or the page moved when the site was rebuilt.</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/services" className="btn btn-primary">See the services <Arrow /></Link>
            <Link href="/" className="btn btn-ghost">Home</Link>
          </div>
        </div>
      </main>
      <Footer />
    </CartProvider>
  );
}
