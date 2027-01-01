'use client';
import { useEffect, useState } from 'react';
import { Avatar } from './Avatar';

// A looping, decorative demo of two people working on one document.
const TITLE = 'Launch plan';
const INTRO = 'One shared page for goals, owners and dates.';
const ITEMS = ['Finalise the scope', 'Review copy with design', 'Ship the first build'];

// When each part starts, in ticks.
const TICK_MS = 55;
const INTRO_AT = TITLE.length + 8;
const ITEM_AT = ITEMS.reduce<number[]>(
  (starts, _, i) => [...starts, i === 0 ? INTRO_AT + INTRO.length + 10 : starts[i - 1] + ITEMS[i - 1].length + 6],
  [],
);
const BOLD_AT = ITEM_AT[2] + ITEMS[2].length + 12;
const COMMENT_AT = BOLD_AT + 20;
const LOOP = COMMENT_AT + 90;

export function Showcase() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    // People who prefer no motion see the finished document.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTick(LOOP - 1);
      return;
    }
    const timer = setInterval(() => setTick((value) => (value + 1) % LOOP), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const typed = (text: string, start: number) => text.slice(0, Math.max(0, tick - start));
  const typing = (text: string, start: number) => tick >= start && tick < start + text.length;
  const caret = (who: 'Alice' | 'Bob') => (
    <span className={`caret ${who.toLowerCase()}`}>
      <b>{who}</b>
    </span>
  );
  const bold = tick >= BOLD_AT;

  return (
    <section className="showcase" aria-hidden="true">
      <div className="stage">
        <div className="window">
          <div className="window-bar">
            <span className="window-tools">
              <b className={bold && tick < BOLD_AT + 20 ? 'on' : ''}>B</b>
              <i>I</i>
              <u>U</u>
              <span>H1</span>
              <span>•≡</span>
            </span>
            <span className="window-saved">{tick > BOLD_AT + 8 ? 'Saved' : 'Saving…'}</span>
            <span className="stack">
              <Avatar name="Alice Chen" />
              <Avatar name="Bob Singh" />
              <Avatar name="Carol Diaz" />
            </span>
          </div>
          <div className="window-body">
            <h3>
              {typed(TITLE, 0)}
              {typing(TITLE, 0) && caret('Alice')}
            </h3>
            <p>
              {typed(INTRO, INTRO_AT)}
              {typing(INTRO, INTRO_AT) && caret('Alice')}
            </p>
            <ul>
              {ITEMS.map((item, i) => {
                const text = typed(item, ITEM_AT[i]);
                const highlight = i === 0 && bold;
                return (
                  <li key={item} className={text ? '' : 'waiting'}>
                    {highlight ? (
                      <>
                        Finalise the <strong className={tick < BOLD_AT + 20 ? 'picked' : ''}>scope</strong>
                      </>
                    ) : (
                      text
                    )}
                    {typing(item, ITEM_AT[i]) && caret('Bob')}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className={`note ${tick >= COMMENT_AT ? 'in' : ''}`}>
          <span className="note-head">
            <Avatar name="Carol Diaz" />
            <strong>Carol</strong>
            <small>just now</small>
          </span>
          Love it. Can we add dates? ✨
        </div>
        <p className="tagline">Write together, in real flow.</p>
      </div>
    </section>
  );
}
