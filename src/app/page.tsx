import HomeHero from "@/components/HomeHero";
import ProjectsSection from "@/components/ProjectsSection";
import SkillsMarque from "@/components/SkillsMarque";
import ContactSection from "@/components/ContactSection";
import Squares from "@/components/blocks/Backgrounds/Squares/Squares";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Squares 
        className="fixed inset-0 w-full h-full -z-10"
        speed={0.1}
        squareSize={40}
        direction='diagonal'
        borderColor='#1a1a1a'
        hoverFillColor='#222'
      />
      <section id="home">
        <HomeHero />
      </section>
      <section id="skills">
        <SkillsMarque />
      </section>
      <section id="projects">
        <ProjectsSection />
      </section>
      <section id="contact">
        <ContactSection />
      </section>
      <Footer />
    </>
  );
}
