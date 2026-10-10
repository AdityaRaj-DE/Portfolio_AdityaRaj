"use client";
import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { getProvider } from "@/lib/content/provider";
import ScrollVelocity from "./blocks/TextAnimations/ScrollVelocity/ScrollVelocity";

const SkillsMarque: React.FC = () => {
    const { theme } = useTheme();
    const [isDarkMode, setIsDarkMode] = useState(true);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsDarkMode(theme === "dark");
    }, [theme]);
    const [skillsString, setSkillsString] = useState<string>("Loading...");

    useEffect(() => {
        const fetchSkills = async () => {
            const provider = getProvider();
            const profile = await provider.getProfile();
            setSkillsString(profile.skills.join(" ● ") + " ● ");
        };
        fetchSkills();
    }, []);

    return (
        <div className="relative h-[10rem] overflow-hidden w-full  bg-transparent">
            {isDarkMode && (
                <>
                    <div className="pointer-events-none sm:w-0 absolute left-0 top-0 h-full lg:w-80 z-10" style={{ background: "linear-gradient(to right, #101010 40%, transparent 100%)" }} />
                    <div className="pointer-events-none absolute sm:w-0 right-0 top-0 h-full lg:w-80 z-10" style={{ background: "linear-gradient(to left, #101010 40%, transparent 100%)" }} />
                </>
            )}
            <ScrollVelocity
                texts={[skillsString]}
                velocity={80}
                className="custom-scroll-text py-4"
            />
        </div>
    );
};

export default SkillsMarque;
