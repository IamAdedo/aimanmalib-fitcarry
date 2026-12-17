"use client";

// "Listen": a made-up sample's result read aloud (config/audio.json, public/audio), with the words written out below so
// nobody has to play it to know what it says (on the landing page behind a "Read the words" disclosure, ADR 0061). Nothing loads until the button is pressed: WebKit fetches a source even with
// preload="none" (measured in e2e/listen.spec.ts), so the element gets its src in the press itself.
import { useRef, useState } from "react";
import type { ListenProps } from "@/audio/script";
import { Icon } from "@/components/Icon";

export function ListenClip({ file, text, lang, labels, fold }: ListenProps & { fold?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(0);
  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (!el.getAttribute("src")) el.src = file;
    if (el.paused) void el.play().catch(() => setPlaying(false));
    else el.pause();
  };
  return (
    <section className="listen" aria-label={labels.title} data-playing={playing ? "yes" : "no"}>
      <div className="listen__head">
        <button type="button" className="listen__play" onClick={toggle} aria-pressed={playing}>
          <Icon name={playing ? "pause" : "play"} />
          {playing ? labels.pause : labels.play}
        </button>
        <p className="listen__title">
          <strong>{labels.title}</strong>
          <span className="listen__meta">
            {labels.length}
            {labels.other ? `. ${labels.other}` : ""}
          </span>
        </p>
      </div>
      <div className="listen__track" aria-hidden="true">
        <span style={{ transform: `scaleX(${done})` }} />
      </div>
      {fold ? (
        <details className="listen__words">
          <summary className="listen__fold">
            <Icon name="plus" className="listen__fold-icon" />
            {fold}
          </summary>
          <p className="listen__text" lang={lang}>
            {text}
          </p>
        </details>
      ) : (
        <p className="listen__text" lang={lang}>
          {text}
        </p>
      )}
      <audio
        ref={audio}
        preload="none"
        onPlay={(e) => {
          // One clip at a time: starting this one pauses any other Listen clip on the page.
          const self = e.currentTarget;
          for (const other of document.querySelectorAll("audio")) if (other !== self && !other.paused) other.pause();
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setDone(0);
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setDone(el.duration ? el.currentTime / el.duration : 0);
        }}
      />
    </section>
  );
}
