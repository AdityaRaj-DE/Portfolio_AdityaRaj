import { getProvider } from "@/lib/content/provider";
import ShinyText from "@/components/blocks/TextAnimations/ShinyText/ShinyText";
import SpotlightCard from "@/components/blocks/Components/SpotlightCard/SpotlightCard";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Projects | Aditya Raj",
  description: "Explore my latest projects and case studies.",
};

export default async function ProjectsPage() {
  const provider = getProvider();
  const projects = await provider.getProjects();

  return (
    <div className="container mx-auto px-4 py-12 md:py-20 max-w-7xl relative z-10">
      <div className="text-center mb-16">
        <ShinyText text="All Projects" disabled={false} speed={3} className="text-4xl md:text-5xl mb-4" />
        <p className="text-[#aaaaaa] mt-4 max-w-2xl mx-auto">
          A collection of my work, ranging from web applications to data analytics tools.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {projects.map((project) => (
          <Link key={project.id} href={`/projects/${project.slug}`} className="block h-full group">
            <SpotlightCard className="h-full custom-spotlight-card p-6 transition-transform duration-300 group-hover:-translate-y-2" spotlightColor="rgba(255, 255, 255, 0.2)">
              <div className="h-48 rounded-2xl overflow-hidden mb-6 relative">
                <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors duration-300 z-10"></div>
                <img 
                  src={project.coverImage} 
                  alt={project.title} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">{project.title}</h3>
              <p className="text-[#aaaaaa] mb-4 text-sm line-clamp-2">{project.summary}</p>
              <div className="flex flex-wrap gap-2 mt-auto">
                {project.technologies.slice(0, 3).map((tech, i) => (
                  <span key={i} className="text-xs px-3 py-1 bg-[#222] text-[#ccc] rounded-full">
                    {tech}
                  </span>
                ))}
                {project.technologies.length > 3 && (
                  <span className="text-xs px-3 py-1 bg-[#222] text-[#ccc] rounded-full">
                    +{project.technologies.length - 3} more
                  </span>
                )}
              </div>
            </SpotlightCard>
          </Link>
        ))}
      </div>
    </div>
  );
}