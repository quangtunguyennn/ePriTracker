import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function useMarketingMotion() {
  const pageRef = useRef(null);

  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;

    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(".marketing-hero-copy > *", {
          y: 24,
          opacity: 0,
          duration: 0.8,
          stagger: 0.12,
        })
        .from(".marketing-hero-feature", {
          y: 32,
          opacity: 0,
          scale: 0.97,
          duration: 1,
        }, "-=0.65");

      gsap.to(".marketing-glow", {
        x: 18,
        y: -16,
        scale: 1.08,
        duration: 4.5,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        stagger: 0.5,
      });

      gsap.to(".marketing-float", {
        y: -7,
        duration: 3.2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });

      gsap.utils.toArray(".marketing-reveal", page).forEach((element) => {
        gsap.fromTo(element, { y: 28, opacity: 0 }, {
          y: 0,
          opacity: 1,
          duration: 0.8,
          ease: "power3.out",
          immediateRender: false,
          scrollTrigger: {
            trigger: element,
            start: "top 88%",
            toggleActions: "play reverse play reverse",
          },
        });
      });
    }, page);

    return () => context.revert();
  }, []);

  return pageRef;
}
