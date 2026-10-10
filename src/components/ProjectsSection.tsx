"use client";
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ShinyText from './blocks/TextAnimations/ShinyText/ShinyText';
import SpotlightCard from './blocks/Components/SpotlightCard/SpotlightCard';
import { getProvider } from '@/lib/content/provider';
import { Project } from '@/lib/content/types';

gsap.registerPlugin(ScrollTrigger);

const ProjectsSection = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const projectCardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    const fetchProjects = async () => {
      const provider = getProvider();
      const data = await provider.getProjects();
      setProjects(data);
    };
    fetchProjects();
  }, []);

  useEffect(() => {
    if (projects.length === 0 || window.innerWidth < 768) return;
    const ctx = gsap.context(() => {
      if (!containerRef.current) return;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top center",
          end: "top 30px",
          scrub: 1,
        }
      });
      if (titleRef.current) {
        tl.from(titleRef.current, {
          y: 100,
          opacity: 0,
          duration: 0.5,
        });
      }
      projectCardsRef.current.forEach((card, index) => {
        if (card) {
          tl.from(card, {
            y: 50,
            opacity: 0,
            scale: 0.95,
            duration: 0.6,
            delay: index * 0.2
          }, "-=0.3");
        }
      });
      ScrollTrigger.refresh();
    }, containerRef);
    return () => ctx.revert();
  }, [projects]);

  return (
    <div ref={containerRef} className="min-h-[60rem] flex flex-col md:flex-row relative px-2 sm:px-4 md:px-8 py-6 md:py-8">
      <div className="w-full flex flex-col gap-4 md:gap-8">
        <div className="text-center">
          <div ref={titleRef} className="w-full py-4 ">
            <ShinyText text="Projects" disabled={false} speed={3} className='custom-class' />
          </div>
        </div>

        <div>
          <div className="w-full flex flex-col md:flex-row flex-wrap gap-4 md:gap-8 justify-center">
            {projects.map((project, idx) => (
              <div key={project.id} ref={(el) => { projectCardsRef.current[idx] = el; }} className='w-full md:w-5/12 flex flex-col'>
                <div className="h-full relative flex flex-col">
                  <a href={project.repositoryUrl || project.liveUrl || "#"} target="_blank" rel="noopener noreferrer">
                    <SpotlightCard className="custom-spotlight-card p-6" spotlightColor="rgba(255, 255, 255, 0.2)">
                      <div className="h-56 rounded-2xl">
                        <img src={project.coverImage} alt={project.title} className="w-full rounded-2xl h-full object-cover bg-zinc-800" />
                      </div>
                      <div className="flex flex-row mt-4">
                        <div>
                          <h1 className="text-2xl text-[#aaaaaa] font-medium pt-4 pb-1">
                            {project.title}
                          </h1>
                          <h1 className="lg:w-[20rem] text-xs">
                            {project.summary}
                          </h1>
                        </div>
                      </div>
                    </SpotlightCard>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectsSection;
