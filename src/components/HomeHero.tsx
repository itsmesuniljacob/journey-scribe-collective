import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import landscape from "@/assets/hero-landscape.jpg";
import switzerland from "@/assets/post-switzerland.jpg";
import singapore from "@/assets/post-singapore.jpg";
import paris from "@/assets/post-paris.jpg";

const photos = [
  { src: landscape, alt: "A dramatic rock butte at dawn beneath a soft pastel sky" },
  { src: switzerland, alt: "Alpine mountains above a mist-filled valley in Switzerland" },
  { src: singapore, alt: "Singapore's Marina Bay skyline at dusk" },
  { src: paris, alt: "An illuminated fairytale castle near Paris at night" },
];

export function HomeHero() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const touchStart = useRef<number | null>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!preference.matches);
    const onChange = () => { if (preference.matches) setPlaying(false); };
    preference.addEventListener("change", onChange);
    return () => preference.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive((current) => (current + 1) % photos.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [playing]);

  function select(index: number) {
    setPlaying(false);
    setActive((index + photos.length) % photos.length);
  }

  const control = "flex size-11 shrink-0 items-center justify-center rounded-full border border-white/40 bg-black/20 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

  return (
    <section
      aria-label="Travel photo slideshow"
      aria-roledescription="carousel"
      className="relative h-screen min-h-[640px] w-full overflow-hidden bg-black text-white"
      onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => {
        const end = event.changedTouches[0]?.clientX;
        if (touchStart.current !== null && end !== undefined && Math.abs(end - touchStart.current) > 50) {
          select(active + (end < touchStart.current ? 1 : -1));
        }
        touchStart.current = null;
      }}
    >
      {photos.map((photo, index) => (
        <div
          key={photo.src}
          role="group"
          aria-roledescription="slide"
          aria-label={`Photo ${index + 1} of ${photos.length}`}
          aria-hidden={active !== index}
          className={`absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none ${active === index ? "opacity-100" : "opacity-0"}`}
        >
          <img
            src={photo.src}
            alt={photo.alt}
            width={1920}
            height={1080}
            fetchPriority={index === 0 ? "high" : "low"}
            className="h-full w-full object-cover"
          />
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/40" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <h1 className="font-serif italic font-normal text-5xl sm:text-6xl md:text-7xl lg:text-[88px] leading-[0.95] tracking-tight">
          my travel blog
        </h1>
        <p className="mt-6 text-[11px] tracked-sm uppercase font-medium opacity-90">
          Travel Diary &nbsp;·&nbsp; Slow Guides
        </p>
      </div>
      <div className="absolute inset-x-0 bottom-16 z-20 flex items-center justify-center gap-3 sm:gap-5">
        <button type="button" aria-label="Previous photo" className={control} onClick={() => select(active - 1)}>
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <div className="flex items-center" role="group" aria-label="Choose a photo">
          {photos.map((photo, index) => (
            <button
              key={photo.src}
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-current={active === index ? "true" : undefined}
              onClick={() => select(index)}
              className="flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
            >
              <span className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${active === index ? "w-6 bg-white" : "w-1.5 bg-white/50"}`} />
            </button>
          ))}
        </div>
        <button type="button" aria-label="Next photo" className={control} onClick={() => select(active + 1)}>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button type="button" aria-label={playing ? "Pause slideshow" : "Play slideshow"} className={control} onClick={() => setPlaying((current) => !current)}>
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        </button>
      </div>
      <div className="absolute inset-x-0 bottom-8 z-10 flex justify-center">
        <span className="text-[10px] tracked-sm uppercase opacity-80">Scroll</span>
      </div>
      <span className="sr-only" aria-live={playing ? "off" : "polite"} aria-atomic="true">Photo {active + 1} of {photos.length}</span>
    </section>
  );
}