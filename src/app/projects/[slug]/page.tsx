import { getProvider } from "@/lib/content/provider";
import ShinyText from "@/components/blocks/TextAnimations/ShinyText/ShinyText";
import SpotlightCard from "@/components/blocks/Components/SpotlightCard/SpotlightCard";
import { notFound } from "next/navigation";
import { FaGithub, FaExternalLinkAlt } from "react-icons/fa";

type Props = {
  params: Promise<{ slug: string }>;
};
export async function generateStaticParams() {
  const provider = getProvider();
  const projects = await provider.getProjects();
  return projects.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({ params }: Props) {
  const resolvedParams = await params;
  const provider = getProvider();
  const project = await provider.getProjectBySlug(resolvedParams.slug);
  
  if (!project) return { title: "Not Found" };
  
  return {
    title: `${project.title} | Aditya Raj`,
    description: project.summary,
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  const resolvedParams = await params;
  const provider = getProvider();
  const project = await provider.getProjectBySlug(resolvedParams.slug);

  if (!project) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-12 md:py-20 max-w-5xl relative z-10">
      <div className="mb-12">
        <ShinyText text={project.title} disabled={false} speed={3} className="text-4xl md:text-6xl mb-6" />
        <p className="text-xl text-[#aaaaaa]">{project.summary}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <SpotlightCard className="p-2 custom-spotlight-card overflow-hidden" spotlightColor="rgba(255, 255, 255, 0.2)">
            <img 
              src={project.coverImage} 
              alt={project.title} 
              className="w-full rounded-xl object-cover h-auto max-h-[500px]" 
            />
          </SpotlightCard>
          
          <SpotlightCard className="p-8 custom-spotlight-card" spotlightColor="rgba(255, 255, 255, 0.1)">
            <h2 className="text-2xl font-bold mb-4">About the Project</h2>
            <div className="text-[#aaaaaa] leading-relaxed space-y-4 whitespace-pre-wrap">
              {project.description}
            </div>
          </SpotlightCard>
        </div>

        <div className="space-y-8">
          <SpotlightCard className="p-8 custom-spotlight-card" spotlightColor="rgba(255, 255, 255, 0.1)">
            <h3 className="text-xl font-bold mb-4">Technologies</h3>
            <div className="flex flex-wrap gap-2">
              {project.technologies.map((tech, i) => (
                <span key={i} className="px-3 py-1.5 bg-[#222] text-[#eee] rounded-lg text-sm font-medium">
                  {tech}
                </span>
              ))}
            </div>
          </SpotlightCard>

          {(project.repositoryUrl || project.liveUrl) && (
            <SpotlightCard className="p-8 custom-spotlight-card" spotlightColor="rgba(255, 255, 255, 0.1)">
              <h3 className="text-xl font-bold mb-4">Links</h3>
              <div className="flex flex-col gap-4">
                {project.repositoryUrl && (
                  <a href={project.repositoryUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-[#aaaaaa] hover:text-white transition-colors p-3 bg-[#222] rounded-xl hover:bg-[#333]">
                    <FaGithub size={24} />
                    <span className="font-medium">View Source Code</span>
                  </a>
                )}
                {project.liveUrl && (
                  <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-[#aaaaaa] hover:text-white transition-colors p-3 bg-[#222] rounded-xl hover:bg-[#333]">
                    <FaExternalLinkAlt size={20} />
                    <span className="font-medium">Live Demo</span>
                  </a>
                )}
              </div>
            </SpotlightCard>
          )}
        </div>
      </div>
    </div>
  );
}