import SmoothScroll from "@/components/SmoothScroll";
import Nav from "@/components/Nav";
import Cursor from "@/components/Cursor";
import Hero from "@/components/Hero";
import SpiralGallery from "@/components/SpiralGallery";
import Artist from "@/components/Artist";
import Styles from "@/components/Styles";
import Booking from "@/components/Booking";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <SmoothScroll>
      <a href="#art" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-blood focus:px-4 focus:py-3 focus:text-bone">
        Skip to the portfolio
      </a>
      <Nav />
      <Cursor />
      <main>
        <Hero />
        <SpiralGallery />
        <Artist />
        <Styles />
        <Booking />
      </main>
      <Footer />
    </SmoothScroll>
  );
}
