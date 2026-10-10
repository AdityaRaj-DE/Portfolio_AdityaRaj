"use client";
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import ShinyText from './blocks/TextAnimations/ShinyText/ShinyText';
import SpotlightCard from './blocks/Components/SpotlightCard/SpotlightCard';
import { getProvider } from '@/lib/content/provider';
import { Profile } from '@/lib/content/types';
import { Link as LinkIcon, Mail } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';


const HomeHero = () => {
  const homeRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLDivElement>(null);
  const helloRef = useRef<HTMLHeadingElement>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      const provider = getProvider();
      setProfile(await provider.getProfile());
    };
    fetchProfile();
  }, []);

  useEffect(() => {
    if (!profile || window.innerWidth < 768) return;
    gsap.set([helloRef.current, textRef.current, quoteRef.current], { opacity: 0, y: 100 });
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.5 }, delay: 2.5 });
      tl.to(helloRef.current, { opacity: 1, y: 0, duration: 0.6 }, "-=0.8");
      tl.to(textRef.current, { opacity: 1, y: 0, duration: 1 }, "-=0.6");
      tl.to(quoteRef.current, { opacity: 1, y: 0, duration: 0.4 }, "-=0.4");
    }, homeRef);
    return () => ctx.revert();
  }, [profile]);

  if (!profile) return null;

  return (
    <div ref={homeRef} className="h-[36rem] flex flex-row justify-between relative">
      <div className="lg:w-80"></div>
      <div className='lg:m-10 m-5'>
        <h1 ref={helloRef} className="text-lg w-fit font-bold text-[#aaaaaa] rounded-full py-2 px-5 bg-[#222222] -z-0">
          ● Hello I&apos;m
        </h1>
        <div ref={textRef} className="mx-3 my-6 lg:w-[43rem] w-full">
          <div>
            <div className='mb-3'>
              <ShinyText text={profile.name} disabled={false} speed={3} className='custom-class lg:text-5xl text-2xl' />
            </div>
            <h1 className='text-3xl font-medium mb-5'>
              {profile.role}
            </h1>
          </div>
          <div className='mb-6' ref={quoteRef}>
            <SpotlightCard className="custom-spotlight-card p-8" spotlightColor="rgba(255, 255, 255, 0.2)">
              {profile.bio}
            </SpotlightCard>
          </div>
          <div className='flex flex-row gap-4'>
            {profile.socials.map((social, idx) => (
              <h1 key={idx} className="w-fit text-[#aaaaaa] rounded-2xl py-2 px-2 bg-[#222222] hover:scale-105 transition-all duration-300 -z-0">
                <a href={social.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center p-1">
                  {social.icon === 'github' ? <FaGithub size={24} /> : social.icon === 'linkedin' ? <FaLinkedin size={24} /> : <LinkIcon size={24} />}
                </a>
              </h1>
            ))}
            <h1 className="w-fit text-[#aaaaaa] rounded-2xl py-2 px-2 bg-[#222222] hover:scale-105 transition-all duration-300 -z-0">
              <a href={`mailto:${profile.email}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center p-1">
                <Mail size={24} />
              </a>
            </h1>
          </div>
        </div>
      </div>
      <div className="lg:w-[25rem] w-0"></div>
    </div>
  );
};

export default HomeHero;
