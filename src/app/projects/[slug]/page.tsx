import { getProvider } from "@/lib/content/provider";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";

export default async function ProjectDetailPage({ params }: { params: { slug: string } }) {
  // Await the params before accessing its properties (Next.js 15+)
  const resolvedParams = await params;
  const { slug } = resolvedParams;
  
  const provider = getProvider();
  const project = await provider.getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  return (
    <>
      <div className="pt-24 min-h-screen px-4 md:px-12 max-w-5xl mx-auto">
        <h1 className="text-4xl md:text-6xl font-bold mb-4">{project.title}</h1>
        <p className="text-xl text-[#aaaaaa] mb-8">{project.summary}</p>
        
        <img 
          src={project.coverImage} 
          alt={project.title} 
          className="w-full rounded-2xl h-64 md:h-96 object-cover bg-zinc-800 mb-8" 
        />

        <div className="prose prose-invert max-w-none">
          <h2 className="text-2xl font-semibold mb-4">Overview</h2>
          <p className="text-[#aaaaaa] mb-8">{project.description}</p>
          
          <h2 className="text-2xl font-semibold mb-4">Technologies</h2>
          <div className="flex flex-wrap gap-2 mb-8">
            {project.technologies.map(tech => (
              <span key={tech} className="bg-[#222222] text-[#aaaaaa] px-3 py-1 rounded-full text-sm">
                {tech}
              </span>
            ))}
          </div>

          <div className="flex gap-4 mb-16">
            {project.repositoryUrl && (
              <a href={project.repositoryUrl} target="_blank" rel="noopener noreferrer" className="bg-[#222222] text-white px-6 py-2 rounded-xl font-medium hover:opacity-90 transition-opacity">
                View Source
              </a>
            )}
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="bg-[#222222] text-[#aaaaaa] hover:text-white px-6 py-2 rounded-xl font-medium transition-colors">
                Live Demo
              </a>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

export async function generateStaticParams() {
  const provider = getProvider();
  const projects = await provider.getProjects();
  
  return projects.map((project) => ({
    slug: project.slug,
  }));
}
