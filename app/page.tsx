"use client";

import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronRight,
  CircleDot,
  Code2,
  Copy,
  MessageSquareText,
  Radio,
  Scissors,
  TimerReset,
} from "lucide-react";
import { useState } from "react";

const workflow = [
  {
    id: "mark",
    number: "01",
    label: "Mark",
    title: "Catch the moment while it happens.",
    copy: "Drop a marker from chat, a hotkey, or Stream Deck. VODkit saves the exact stream time and the context around it.",
    event: "Marker added",
    meta: "01:42:18 · “great auth rant”",
  },
  {
    id: "sync",
    number: "02",
    label: "Sync",
    title: "Keep chat attached to the story.",
    copy: "The matching chat window stays linked as you trim. Adjust delay once, then export YTT, VTT, ASS, or JSON.",
    event: "Chat synchronized",
    meta: "+5.2s delay · 1,284 messages",
  },
  {
    id: "publish",
    number: "03",
    label: "Publish",
    title: "Ship the cut and its context together.",
    copy: "Review the queue, set metadata, and hand YouTube both the video and a toggleable Twitch chat caption track.",
    event: "Ready to publish",
    meta: "18:42 cut · chat.ytt attached",
  },
];

const chatMessages = [
  ["bytebender", "wait this is actually clean", "green"],
  ["pixelwitch", "the marker caught it perfectly", "blue"],
  ["shipfast", "chat as captions is wild", "purple"],
  ["nullish", "W open source", "orange"],
];

export default function Home() {
  const [activeStep, setActiveStep] = useState(0);
  const [chatVisible, setChatVisible] = useState(true);
  const [copied, setCopied] = useState(false);
  const active = workflow[activeStep];

  async function copyCommand() {
    const command = "npx vodkit init";

    try {
      await navigator.clipboard.writeText(command);
    } catch {
      const input = document.createElement("textarea");
      input.value = command;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="VODkit home">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <b />
          </span>
          <span>vodkit</span>
        </a>

        <nav aria-label="Main navigation">
          <a href="#workflow">Workflow</a>
          <a href="#toolkit">Toolkit</a>
          <a href="#source">Open source</a>
        </nav>

        <a className="header-cta" href="#source">
          <Code2 size={16} aria-hidden="true" />
          Follow the build
        </a>
      </header>

      <section className="hero page-shell" id="top">
        <div className="hero-copy">
          <div className="eyebrow reveal reveal-1">
            <span className="live-dot" />
            Open source · In development
          </div>
          <h1 className="reveal reveal-2">
            Your stream ends.
            <br />
            The story <em>doesn&apos;t.</em>
          </h1>
          <p className="hero-description reveal reveal-3">
            Mark moments live. Keep chat in sync. Review, cut, and publish—without
            stitching together six different tools.
          </p>
          <div className="hero-actions reveal reveal-4">
            <a className="button button-primary" href="#workflow">
              See how it works
              <ArrowDown size={17} aria-hidden="true" />
            </a>
            <a className="text-link" href="#source">
              Built in public
              <ArrowRight size={17} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="demo-wrap reveal reveal-3">
          <div className="demo-label">
            <span>LIVE WORKFLOW</span>
            <span>01:42:18</span>
          </div>
          <div className="product-window">
            <div className="window-bar">
              <div className="window-title">
                <span className="window-logo">V</span>
                Stream 082
              </div>
              <div className="window-state">
                <span /> Recording
              </div>
            </div>

            <div className="preview-stage">
              <div className="video-panel">
                <div className="code-card" aria-hidden="true">
                  <div><span>01</span> <b>export</b> <i>async function</i> publish()</div>
                  <div><span>02</span> &nbsp;&nbsp;<b>const</b> cut = <i>await</i> vod.mark()</div>
                  <div><span>03</span> &nbsp;&nbsp;<b>const</b> chat = cut.sync()</div>
                  <div><span>04</span> &nbsp;&nbsp;<i>return</i> cut.with(chat)</div>
                  <div><span>05</span> <i>{"}"}</i></div>
                </div>
                <div className="speaker-card" aria-label="Streamer camera preview">
                  <span className="speaker-head" />
                  <span className="speaker-body" />
                </div>
                <div className="marker-toast">
                  <CircleDot size={14} aria-hidden="true" />
                  Marker saved
                  <span>01:42:18</span>
                </div>
              </div>

              <div className={`chat-panel ${chatVisible ? "" : "chat-hidden"}`}>
                <div className="chat-heading">
                  <span>Twitch chat</span>
                  <span>1.2k</span>
                </div>
                <div className="chat-feed" aria-live="polite">
                  {chatVisible ? (
                    chatMessages.map(([name, message, color]) => (
                      <p key={name}>
                        <b className={`user-${color}`}>{name}</b>
                        <span>{message}</span>
                      </p>
                    ))
                  ) : (
                    <div className="chat-off">
                      <MessageSquareText size={19} aria-hidden="true" />
                      Caption track hidden
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="player-row">
              <button
                className={`cc-toggle ${chatVisible ? "is-on" : ""}`}
                type="button"
                role="switch"
                aria-checked={chatVisible}
                onClick={() => setChatVisible((visible) => !visible)}
              >
                <span>CC</span>
                Twitch chat
              </button>
              <span className="player-time">01:41:52 / 03:18:09</span>
            </div>

            <div className="timeline">
              <div className="track-labels">
                <span>VIDEO</span>
                <span>CHAT</span>
              </div>
              <div className="tracks">
                <div className="video-track">
                  <i /><i /><i /><i /><i /><i /><i /><i />
                </div>
                <div className="chat-track">
                  {Array.from({ length: 24 }, (_, index) => (
                    <i key={index} style={{ height: `${8 + ((index * 7) % 15)}px` }} />
                  ))}
                </div>
                <span className="playhead"><b>MARK</b></span>
              </div>
            </div>
          </div>
          <p className="demo-hint">
            Try it: toggle the <strong>CC Twitch chat</strong> track.
          </p>
        </div>
      </section>

      <div className="compatibility" aria-label="Compatible platforms and formats">
        <div className="compatibility-track">
          <span>TWITCH</span><i />
          <span>YOUTUBE</span><i />
          <span>OBS</span><i />
          <span>STREAM DECK</span><i />
          <span>YTT</span><i />
          <span>VTT</span><i />
          <span>JSON</span>
        </div>
      </div>

      <section className="workflow-section page-shell" id="workflow">
        <div className="section-heading">
          <p className="section-kicker">THE WORKFLOW</p>
          <h2>From live moment to lasting video.</h2>
          <p>One timeline follows the context all the way through.</p>
        </div>

        <div className="workflow-grid">
          <div className="step-list" role="tablist" aria-label="VODkit workflow">
            {workflow.map((step, index) => (
              <button
                key={step.id}
                id={`tab-${step.id}`}
                className={index === activeStep ? "active" : ""}
                type="button"
                role="tab"
                aria-selected={index === activeStep}
                aria-controls="workflow-detail"
                onClick={() => setActiveStep(index)}
              >
                <span>{step.number}</span>
                <strong>{step.label}</strong>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            ))}
          </div>

          <article
            className="step-detail"
            id="workflow-detail"
            role="tabpanel"
            aria-labelledby={`tab-${active.id}`}
          >
            <div className="step-icon" aria-hidden="true">
              {activeStep === 0 && <Radio size={22} />}
              {activeStep === 1 && <TimerReset size={22} />}
              {activeStep === 2 && <Scissors size={22} />}
            </div>
            <p className="step-number">STEP {active.number}</p>
            <h3>{active.title}</h3>
            <p className="step-copy">{active.copy}</p>
            <div className="event-card">
              <span className="event-check"><Check size={14} /></span>
              <span>
                <strong>{active.event}</strong>
                <small>{active.meta}</small>
              </span>
            </div>
          </article>
        </div>
      </section>

      <section className="toolkit-section" id="toolkit">
        <div className="page-shell">
          <div className="section-heading section-heading-light">
            <p className="section-kicker">THE TOOLKIT</p>
            <h2>Small tools. One clean pipeline.</h2>
          </div>

          <div className="feature-grid">
            <article className="feature-card feature-wide">
              <div className="feature-topline">
                <span>01 / MARKERS</span>
                <Radio size={19} aria-hidden="true" />
              </div>
              <h3>Mark it live.</h3>
              <p>Hotkey, chat command, Stream Deck, or API. Add a note now; find the exact moment later.</p>
              <div className="marker-command">
                <span>!mark</span>
                <strong>great explanation of RSCs</strong>
                <small>01:42:18</small>
              </div>
            </article>

            <article className="feature-card">
              <div className="feature-topline">
                <span>02 / CHAT TRACKS</span>
                <MessageSquareText size={19} aria-hidden="true" />
              </div>
              <h3>Context, optional.</h3>
              <p>Preserve usernames, colors, timing, and emotes as a toggleable subtitle track—not pixels burned into the video.</p>
              <div className="format-row">
                <span>YTT</span><span>VTT</span><span>ASS</span><span>JSON</span>
              </div>
            </article>

            <article className="feature-card">
              <div className="feature-topline">
                <span>03 / REVIEW QUEUE</span>
                <Scissors size={19} aria-hidden="true" />
              </div>
              <h3>Only the good parts.</h3>
              <p>Markers become a review queue with pre-roll, post-roll, notes, chat activity, and publish status.</p>
              <div className="queue-mini">
                <span><i /> 3 ready</span>
                <span><i /> 1 review</span>
                <span><i /> 8 published</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="source-section page-shell" id="source">
        <div className="source-copy">
          <p className="section-kicker">OPEN BY DEFAULT</p>
          <h2>Your stream.<br />Your files.<br />Your workflow.</h2>
        </div>
        <div className="source-detail">
          <p>
            VODkit is designed as an open-source toolkit, not a walled garden.
            Run it locally, bring your own storage, and swap any part of the pipeline.
          </p>
          <ul>
            <li><Check size={15} /> Self-hostable from day one</li>
            <li><Check size={15} /> Local-first media processing</li>
            <li><Check size={15} /> Plain, portable export formats</li>
          </ul>
          <div className="command-box">
            <code><span>$</span> npx vodkit init</code>
            <button type="button" onClick={copyCommand} aria-label="Copy install command">
              {copied ? <Check size={17} /> : <Copy size={17} />}
              <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <p className="coming-soon">CLI preview · coming soon</p>
        </div>
      </section>

      <section className="final-cta page-shell">
        <div>
          <span className="eyebrow"><span className="live-dot" /> BUILT FOR THE REPLAY</span>
          <h2>Make the stream<br />worth rewatching.</h2>
        </div>
        <a className="button button-inverse" href="#top">
          Back to the top
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      </section>

      <footer className="site-footer page-shell">
        <a className="brand" href="#top" aria-label="VODkit home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /><b /></span>
          <span>vodkit</span>
        </a>
        <p>The open-source post-stream toolkit.</p>
        <span>© 2026 · Built in public</span>
      </footer>
    </main>
  );
}
