"use client";

import { useRef, useState, useEffect } from "react";

import {wings as services} from "@/lib/public-content";

export default function Services() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [grabbing, setGrabbing] = useState(false);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onScroll = () => {
      const max = el.scrollWidth - el.clientWidth;
      setProgress(max > 0 ? el.scrollLeft / max : 0);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section className="nexto-section overflow-hidden" id="solutions">
      {/* Header */}
      <div className="nexto-wrap">
        <div className="nexto-section-head">
          <div>
            <span className="nexto-eyebrow">solutions</span>
            <h2 className="mt-[18px]">
              The bits we{" "}
              <em className="italic font-light">obsess</em>{" "}
              over,
              <br />
              so you don&apos;t have to.
            </h2>
          </div>
          <p className="nexto-section-lede">
            Six business wings. Explore the services and resources that fit your project.
          </p>
        </div>
      </div>

      {/* Scroll track — bleeds past nexto-wrap padding */}
      <div
        ref={trackRef} tabIndex={0} role="region" aria-label="Business wings, horizontal scroll"
        onMouseDown={() => setGrabbing(true)}
        onMouseUp={() => setGrabbing(false)}
        onMouseLeave={() => setGrabbing(false)}
        className={`nexto-scroll-track ${grabbing ? "nexto-scroll-grabbing" : ""}`}
      >
        {/* Left pad to align with content */}
        <div className="nexto-scroll-pad" aria-hidden />

        {services.map((s, i) => (
          <a key={s.title} href={s.href} className={`nexto-scroll-tile nexto-card ${s.accent}`}>
            {/* Top accent area */}
            <div className="nexto-tile-top">
              <span aria-hidden="true" className="nexto-icon nexto-gradient-text text-[38px] leading-none">
                {s.icon}
              </span>
              <span className="nexto-tile-num text-[12px] font-semibold text-[#aaa] tabular-nums">
                0{i + 1}
              </span>
            </div>

            {/* Content */}
            <div className="nexto-tile-body">
              <h3 className="text-[20px] font-semibold tracking-[-0.4px] text-[#0f0f0f]">
                {s.title}
              </h3>
              <p className="text-[14px] text-[#646464] leading-[1.6] mt-2">{s.body}</p>
            </div>

            {/* Footer */}
            <div className="nexto-tile-footer">
              <span className="text-[12.5px] text-[#555] font-medium">{s.meta}</span>
              <span className="w-[30px] h-[30px] rounded-full bg-[#111] text-white inline-flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
          </a>
        ))}

        {/* Right pad */}
        <div className="nexto-scroll-pad" aria-hidden />
      </div>

      {/* Progress bar */}
      <div className="nexto-wrap mt-6">
        <div className="nexto-scroll-progress-track">
          <div
            className="nexto-scroll-progress-bar"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <p className="text-[11.5px] text-[#646464] mt-2 select-none">
          Scroll to explore →
        </p>
      </div>
    </section>
  );
}
