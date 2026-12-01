import HangarSection from "@/components/HangarSection";
import Header from "@/components/Header";
import { PRODUCTS } from "@/lib/products";

export default function HomePage() {
  return (
    <div className="relative min-h-screen bg-sage text-wine">
      <Header />
      <main id="main-content">
        <HangarSection products={PRODUCTS} />
      </main>
    </div>
  );
}
