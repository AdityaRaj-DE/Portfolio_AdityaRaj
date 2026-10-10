"use client";
import { useEffect, useRef, useState } from "react";
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ShinyText from "./blocks/TextAnimations/ShinyText/ShinyText";
import SpotlightCard from "./blocks/Components/SpotlightCard/SpotlightCard";
import { getProvider } from '@/lib/content/provider';
import { Profile } from '@/lib/content/types';
import { Link as LinkIcon, Mail } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';


gsap.registerPlugin(ScrollTrigger);

const ContactSection = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const socialTitleRef = useRef<HTMLHeadingElement>(null);
  const socialLinksRef = useRef<(HTMLDivElement | null)[]>([]);
  const spotlightCardRef = useRef<HTMLDivElement>(null);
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
    const ctx = gsap.context(() => {
      if (!containerRef.current) return;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top center",
          end: "top 105px",
          scrub: 1,
        }
      });
      if (titleRef.current) tl.from(titleRef.current, { y: 50, opacity: 0, duration: 0.8 });
      if (spotlightCardRef.current) tl.from(spotlightCardRef.current, { y: 30, opacity: 0, duration: 0.6 }, "-=0.3");
      if (socialTitleRef.current) tl.from(socialTitleRef.current, { y: 20, opacity: 0, duration: 0.5 }, "-=0.2");
      
      socialLinksRef.current.forEach((link, index) => {
        if (link) tl.from(link, { scale: 0.8, opacity: 0, duration: 0.4, delay: index * 0.1 }, "-=0.1");
      });
      ScrollTrigger.refresh();
    }, containerRef);
    return () => ctx.revert();
  }, [profile]);

  if (!profile) return null;

  return (
    <div ref={containerRef} className="h-full relative flex flex-col py-8 overflow-y-hidden overflow-x-hidden px-2 sm:px-4 md:px-8">
      <div>
        <div className="text-center">
          <div ref={titleRef} className="w-full py-4 ">
            <ShinyText text="Contact" disabled={false} speed={3} className='custom-class' />
          </div>
        </div>
      </div>
      <div className="flex w-full justify-center items-center py-10">
        <div ref={spotlightCardRef} className="w-full max-w-2xl">
          <h1 ref={socialTitleRef} className="text-2xl md:text-3xl font-medium mb-5 text-center">Let&apos;s Connect</h1>
          <SpotlightCard className="custom-spotlight-card p-6 md:p-10" spotlightColor="rgba(255, 255, 255, 0.2)">
            <h1 className="mb-4 text-[#aaaaaa] text-base md:text-lg text-center">
              I&apos;m open to internships and entry-level job opportunities in web development and software engineering.
            </h1>
            <h1 className="mb-8 md:mb-12 text-[#aaaaaa] text-base md:text-lg text-center">Feel free to reach out — I&apos;d be happy to connect!</h1>
            
            <div className="flex flex-row justify-center gap-6">
              {profile.socials.map((social, idx) => (
                <div key={idx} ref={(el) => { socialLinksRef.current[idx] = el; }} className="flex flex-row p-1 justify-center hover:scale-110 transition-all duration-300 items-center">
                  <a href={social.url} target="_blank" rel="noopener noreferrer" className="h-16 w-16 bg-[#222222] rounded-2xl flex items-center justify-center text-[#aaaaaa] hover:text-white">
                    {social.icon === 'github' ? <FaGithub size={32} /> : social.icon === 'linkedin' ? <FaLinkedin size={32} /> : <LinkIcon size={32} />}
                  </a>
                </div>
              ))}
              <div ref={(el) => { socialLinksRef.current[profile.socials.length] = el; }} className="flex flex-row p-1 justify-center hover:scale-110 transition-all duration-300 items-center">
                <a href={`mailto:${profile.email}`} target="_blank" rel="noopener noreferrer" className="h-16 w-16 bg-[#222222] rounded-2xl flex items-center justify-center text-[#aaaaaa] hover:text-white">
                  <Mail size={32} />
                </a>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
};

export default ContactSection;
