import { getProvider } from "@/lib/content/provider";
import ShinyText from "@/components/blocks/TextAnimations/ShinyText/ShinyText";
import SpotlightCard from "@/components/blocks/Components/SpotlightCard/SpotlightCard";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Experience | Aditya Raj",
  description: "My professional experience and work history.",
};

export default async function ExperiencePage() {
  const provider = getProvider();
  const experiences = await provider.getExperience();

  return (
    <div className="container mx-auto px-4 py-12 md:py-20 max-w-4xl relative z-10">
      <div className="text-center mb-16">
        <ShinyText text="Experience" disabled={false} speed={3} className="text-4xl md:text-5xl mb-4" />
        <p className="text-[#aaaaaa] mt-4 max-w-2xl mx-auto">
          My professional journey and technical roles.
        </p>
      </div>

      <div className="space-y-8">
        {experiences.length === 0 ? (
          <div className="text-center text-[#888] py-10">No experience records found.</div>
        ) : (
          experiences.map((exp) => (
            <SpotlightCard key={exp.id} className="p-6 md:p-8 custom-spotlight-card relative" spotlightColor="rgba(255, 255, 255, 0.15)">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-2xl font-bold text-white">{exp.role}</h3>
                  <h4 className="text-lg text-[#00bb77] font-medium mt-1">{exp.company}</h4>
                </div>
                <div className="inline-block px-4 py-1.5 rounded-full bg-[#222] text-[#ccc] text-sm whitespace-nowrap border border-[#333]">
                  {exp.startDate} — {exp.endDate || "Present"}
                </div>
              </div>
              
              <p className="text-[#aaaaaa] leading-relaxed mb-6">
                {exp.description}
              </p>
              
              {exp.technologies && exp.technologies.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-4 border-t border-[#333]/50">
                  {exp.technologies.map((tech, i) => (
                    <span key={i} className="text-xs px-3 py-1 bg-[#1a1a1a] text-[#aaa] rounded-full border border-[#2a2a2a]">
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </SpotlightCard>
          ))
        )}
      </div>
    </div>
  );
}