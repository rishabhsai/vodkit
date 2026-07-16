"use client";

import {
  Check,
  Code2,
  Download,
  FileJson,
  LockKeyhole,
  Pause,
  Play,
  RotateCcw,
  UploadCloud,
} from "lucide-react";
import { ChangeEvent, DragEvent, useEffect, useMemo, useState } from "react";
import {
  ChatMessage,
  ChatPosition,
  ChatSettings,
  demoMessages,
  effectiveUsernameColor,
  formatTimestamp,
  generateYtt,
  getVisibleMessages,
  parseTwitchChat,
} from "@/lib/twitch-chat";

const defaultSettings: ChatSettings = {
  useTwitchColors: true,
  showUsernames: true,
  usernameColor: "#A7F32B",
  textColor: "#FFFFFF",
  backgroundColor: "#000000",
  backgroundOpacity: 58,
  fontSize: 100,
  maxLines: 8,
  maxCharacters: 34,
  position: "top-right",
  offset: 0,
};

const MAX_FILE_SIZE = 50 * 1024 * 1024;

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>(demoMessages);
  const [settings, setSettings] = useState<ChatSettings>(defaultSettings);
  const [fileName, setFileName] = useState("demo-chat.json");
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(12);
  const [playing, setPlaying] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const firstTime = Math.max(0, (messages[0]?.time ?? 0) + settings.offset);
  const duration = Math.max(5, (messages.at(-1)?.time ?? 0) + settings.offset + 5);
  const visibleMessages = useMemo(
    () => getVisibleMessages(messages, currentTime, settings),
    [messages, currentTime, settings],
  );

  useEffect(() => {
    if (!playing) return;

    const timer = window.setInterval(() => {
      setCurrentTime((time) => {
        if (time >= duration) {
          setPlaying(false);
          return firstTime;
        }
        return Math.min(duration, time + 0.1);
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [duration, firstTime, playing]);

  async function loadFile(file: File) {
    setError(null);
    setDownloaded(false);
    setPlaying(false);

    if (!file.name.toLowerCase().endsWith(".json")) {
      setError("Choose a JSON chat export from TwitchDownloader.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("That file is over 50 MB. Trim the chat export before loading it here.");
      return;
    }

    try {
      const parsed = parseTwitchChat(JSON.parse(await file.text()));
      setMessages(parsed);
      setFileName(file.name);
      setFileSize(file.size);
      setCurrentTime(Math.max(0, parsed[0].time + settings.offset));
    } catch (fileError) {
      setError(fileError instanceof Error ? fileError.message : "This file could not be read.");
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void loadFile(file);
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void loadFile(file);
  }

  function updateSetting<K extends keyof ChatSettings>(key: K, value: ChatSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
    setDownloaded(false);
  }

  function downloadYtt() {
    try {
      setError(null);
      const ytt = generateYtt(messages, settings);
      const blob = new Blob([ytt], { type: "application/xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${fileName.replace(/\.json$/i, "") || "twitch-chat"}.ytt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2200);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "The subtitle file could not be generated.");
    }
  }

  const previewStyle = {
    "--chat-bg": hexToRgba(settings.backgroundColor, settings.backgroundOpacity / 100),
    "--chat-text": settings.textColor,
    "--chat-size": `${14 + settings.fontSize * 0.055}px`,
    "--chat-width": `${settings.maxCharacters + 4}ch`,
  } as React.CSSProperties;

  return (
    <main>
      <header className="site-header page-shell">
        <a className="brand" href="#top" aria-label="VODkit home">
          <BrandMark />
          <span>vodkit</span>
        </a>
        <div className="header-right">
          <span className="local-badge"><LockKeyhole size={13} /> Runs locally</span>
          <a href="https://github.com/rishabhsai/vodkit" target="_blank" rel="noreferrer">
            <Code2 size={17} />
            <span>GitHub</span>
          </a>
        </div>
      </header>

      <section className="intro page-shell" id="top">
        <p className="eyebrow"><span /> TWITCH CHAT → YOUTUBE YTT</p>
        <h1>Turn Twitch chat into<br />YouTube captions.</h1>
        <p className="intro-copy">
          Drop in a chat export, make it look right, then download a subtitle
          track your viewers can turn on or off.
        </p>
      </section>

      <section className="workspace page-shell" aria-label="Twitch chat converter">
        <aside className="settings-panel">
          <div className="panel-heading">
            <div>
              <span className="step-number">01</span>
              <h2>Chat file</h2>
            </div>
            <span className="private-label">Never uploaded</span>
          </div>

          <label
            className={`drop-zone ${dragging ? "is-dragging" : ""} ${error ? "has-error" : ""}`}
            onDragEnter={() => setDragging(true)}
            onDragLeave={() => setDragging(false)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={onDrop}
          >
            <input type="file" accept=".json,application/json" onChange={onFileChange} />
            <span className="upload-icon"><UploadCloud size={21} /></span>
            <span>
              <strong>Drop Twitch chat JSON here</strong>
              <small>or click to choose a file · max 50 MB</small>
            </span>
          </label>

          {error && <p className="error-message" role="alert">{error}</p>}

          <div className="loaded-file">
            <span className="file-icon"><FileJson size={18} /></span>
            <span>
              <strong>{fileName}</strong>
              <small>
                {messages.length.toLocaleString()} messages
                {fileSize !== null ? ` · ${formatFileSize(fileSize)}` : " · sample data"}
              </small>
            </span>
            <span className="file-check"><Check size={13} /></span>
          </div>

          <div className="section-rule" />

          <div className="panel-heading compact">
            <div>
              <span className="step-number">02</span>
              <h2>Appearance</h2>
            </div>
            <button
              className="reset-button"
              type="button"
              onClick={() => setSettings(defaultSettings)}
            >
              <RotateCcw size={13} /> Reset
            </button>
          </div>

          <div className="setting-list">
            <SettingRow label="Twitch username colors" detail="Preserve each chatter's color">
              <Toggle
                checked={settings.useTwitchColors}
                onChange={(value) => updateSetting("useTwitchColors", value)}
              />
            </SettingRow>

            <SettingRow label="Show usernames">
              <Toggle
                checked={settings.showUsernames}
                onChange={(value) => updateSetting("showUsernames", value)}
              />
            </SettingRow>

            {!settings.useTwitchColors && settings.showUsernames && (
              <SettingRow label="Username color">
                <ColorControl
                  value={settings.usernameColor}
                  onChange={(value) => updateSetting("usernameColor", value)}
                />
              </SettingRow>
            )}

            <SettingRow label="Message color">
              <ColorControl
                value={settings.textColor}
                onChange={(value) => updateSetting("textColor", value)}
              />
            </SettingRow>

            <SettingRow label="Background">
              <ColorControl
                value={settings.backgroundColor}
                onChange={(value) => updateSetting("backgroundColor", value)}
              />
            </SettingRow>

            <SettingRow label="Background opacity" value={`${settings.backgroundOpacity}%`} stacked>
              <input
                className="range-input"
                type="range"
                min="0"
                max="100"
                value={settings.backgroundOpacity}
                onChange={(event) => updateSetting("backgroundOpacity", Number(event.target.value))}
              />
            </SettingRow>

            <SettingRow label="Text size" value={`${settings.fontSize}%`} stacked>
              <input
                className="range-input"
                type="range"
                min="50"
                max="180"
                value={settings.fontSize}
                onChange={(event) => updateSetting("fontSize", Number(event.target.value))}
              />
            </SettingRow>

            <SettingRow label="Position">
              <select
                value={settings.position}
                onChange={(event) => updateSetting("position", event.target.value as ChatPosition)}
                aria-label="Chat position"
              >
                <option value="top-left">Top left</option>
                <option value="top-right">Top right</option>
                <option value="bottom-left">Bottom left</option>
                <option value="bottom-right">Bottom right</option>
              </select>
            </SettingRow>

            <SettingRow label="Maximum lines">
              <NumberControl
                value={settings.maxLines}
                min={2}
                max={16}
                onChange={(value) => updateSetting("maxLines", value)}
              />
            </SettingRow>

            <SettingRow label="Characters per line">
              <NumberControl
                value={settings.maxCharacters}
                min={18}
                max={70}
                onChange={(value) => updateSetting("maxCharacters", value)}
              />
            </SettingRow>
          </div>

          <div className="section-rule" />

          <div className="panel-heading compact">
            <div>
              <span className="step-number">03</span>
              <h2>Sync</h2>
            </div>
          </div>

          <div className="offset-control">
            <span>
              <strong>Global offset</strong>
              <small>Positive values delay the chat</small>
            </span>
            <label>
              <input
                type="number"
                min="-3600"
                max="3600"
                step="0.1"
                value={settings.offset}
                onChange={(event) => updateSetting("offset", Number(event.target.value) || 0)}
                aria-label="Global chat offset in seconds"
              />
              <span>sec</span>
            </label>
          </div>
        </aside>

        <div className="preview-panel">
          <div className="preview-heading">
            <div>
              <span className="step-number">PREVIEW</span>
              <h2>How it will look on YouTube</h2>
            </div>
            <span className="preview-status"><i /> Live preview</span>
          </div>

          <div className="video-preview" style={previewStyle}>
            <div className="fake-editor" aria-hidden="true">
              <div className="editor-tabs"><span>stream.ts</span><span>chat.ytt</span></div>
              <div className="editor-code">
                <p><i>01</i><b>export</b> async function publish() {'{'}</p>
                <p><i>02</i>&nbsp;&nbsp;<b>const</b> chat = await sync()</p>
                <p><i>03</i>&nbsp;&nbsp;<b>return</b> video.with(chat)</p>
                <p><i>04</i>{'}'}</p>
              </div>
              <div className="camera-tile"><span /><i /></div>
            </div>

            <div className={`chat-preview chat-${settings.position}`}>
              <div className="chat-language">English · Twitch chat</div>
              <div className="chat-lines">
                {visibleMessages.length ? visibleMessages.map((message) => (
                  <p key={message.id}>
                    {settings.showUsernames && (
                      <strong style={{ color: effectiveUsernameColor(message, settings) }}>
                        {message.username}:
                      </strong>
                    )}
                    <span>{message.text}</span>
                  </p>
                )) : (
                  <p className="empty-chat">Move the playhead past a chat message.</p>
                )}
              </div>
            </div>

            <div className="youtube-controls" aria-hidden="true">
              <span className="play-glyph">▶</span>
              <span className="progress-track"><i style={{ width: `${(currentTime / duration) * 100}%` }} /></span>
              <span className="cc-glyph">CC</span>
              <span className="gear-glyph">⚙</span>
            </div>
          </div>

          <div className="timeline-control">
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              aria-label={playing ? "Pause preview" : "Play preview"}
            >
              {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
            </button>
            <span>{formatTimestamp(currentTime)}</span>
            <input
              type="range"
              min="0"
              max={duration}
              step="0.1"
              value={Math.min(currentTime, duration)}
              onChange={(event) => {
                setPlaying(false);
                setCurrentTime(Number(event.target.value));
              }}
              aria-label="Preview playhead"
            />
            <span>{formatTimestamp(duration)}</span>
          </div>

          <div className="export-card">
            <div className="export-copy">
              <span className="export-icon"><FileJson size={19} /></span>
              <span>
                <strong>{fileName.replace(/\.json$/i, "")}.ytt</strong>
                <small>Styled YouTube subtitle file · {messages.length.toLocaleString()} messages</small>
              </span>
            </div>
            <button className="download-button" type="button" onClick={downloadYtt}>
              {downloaded ? <Check size={17} /> : <Download size={17} />}
              {downloaded ? "Downloaded" : "Download .ytt"}
            </button>
          </div>

          <div className="privacy-note">
            <LockKeyhole size={14} />
            <span><strong>Your file stays on your device.</strong> Parsing, previewing, and conversion happen in this tab.</span>
          </div>
        </div>
      </section>

      <section className="how-it-works page-shell">
        <p className="eyebrow"><span /> THREE SMALL STEPS</p>
        <div className="how-grid">
          <article><span>01</span><h3>Export chat</h3><p>Download the VOD chat as JSON with TwitchDownloader.</p></article>
          <article><span>02</span><h3>Style and sync</h3><p>Preview colors, placement, line count, and timing in the browser.</p></article>
          <article><span>03</span><h3>Add to YouTube</h3><p>Upload the generated YTT file as a subtitle track in YouTube Studio.</p></article>
        </div>
      </section>

      <footer className="site-footer page-shell">
        <a className="brand" href="#top"><BrandMark /><span>vodkit</span></a>
        <p>Open source. Local-first. No chat data collected.</p>
        <a href="https://github.com/rishabhsai/vodkit" target="_blank" rel="noreferrer">View source ↗</a>
      </footer>
    </main>
  );
}

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true"><i /><i /><i /><b /></span>;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      className={`toggle ${checked ? "is-on" : ""}`}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

function SettingRow({
  label,
  detail,
  value,
  stacked = false,
  children,
}: {
  label: string;
  detail?: string;
  value?: string;
  stacked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`setting-row ${stacked ? "is-stacked" : ""}`}>
      <span className="setting-label">
        <span><strong>{label}</strong>{value && <em>{value}</em>}</span>
        {detail && <small>{detail}</small>}
      </span>
      {children}
    </div>
  );
}

function ColorControl({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="color-control">
      <span style={{ background: value }} />
      <code>{value.toUpperCase()}</code>
      <input type="color" value={value} onChange={(event) => onChange(event.target.value.toUpperCase())} />
    </label>
  );
}

function NumberControl({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <span className="number-control">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} aria-label="Decrease">−</button>
      <span>{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} aria-label="Increase">+</button>
    </span>
  );
}

function hexToRgba(hex: string, opacity: number) {
  const clean = hex.replace("#", "");
  const red = Number.parseInt(clean.slice(0, 2), 16);
  const green = Number.parseInt(clean.slice(2, 4), 16);
  const blue = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
