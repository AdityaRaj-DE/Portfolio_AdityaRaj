import ContactSection from "@/components/ContactSection";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact | Aditya Raj",
  description: "Get in touch with me.",
};

export default function ContactPage() {
  return (
    <div className="container mx-auto px-4 py-12 md:py-20 relative z-10 flex flex-col items-center min-h-[70vh]">
      <ContactSection />
    </div>
  );
}