import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Camera } from "lucide-react";
import { Button } from "../../components/ui";
import type { ShopItem } from "../rewards/model";
import { ProfileIcon } from "../rewards/visuals";
import {
  frameColors,
  frameStyles,
  type CustomFrame,
} from "../../lib/preferences";

const size = 400;
function circle() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const drawing = canvas.getContext("2d");
  if (!drawing) throw Error("This device could not open the image editor.");
  drawing.beginPath();
  drawing.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
  drawing.clip();
  return { canvas, drawing };
}

/** Backgrounds for the built-in profile pictures. */
export const backgrounds = [
  ["Night", "#2c2650", "#4b3f8f"],
  ["Ocean", "#0984e3", "#00cec9"],
  ["Sunset", "#e17055", "#fdcb6e"],
  ["Forest", "#00b894", "#2d6a4f"],
  ["Berry", "#e84393", "#6c5ce7"],
  ["Ember", "#d63031", "#e17055"],
  ["Mint", "#55efc4", "#81ecec"],
  ["Slate", "#2d3436", "#636e72"],
  ["Gold", "#f39c12", "#ffeaa7"],
  ["Sky", "#74b9ff", "#a29bfe"],
] as const;
export const pictureGroups = [
  ["Games", ["🎮", "🕹️", "👾", "🎲", "🧩", "🏆", "🎯", "🃏"]],
  ["Animals", ["🦊", "🐱", "🐸", "🦉", "🐙", "🐝", "🐼", "🐧", "🦁", "🐢"]],
  ["Fantasy", ["🐉", "🧙", "🧚", "🦄", "🧛", "🧜", "🤖", "👻"]],
  ["Space", ["🚀", "🌙", "☀️", "🪐", "⭐", "☄️", "🛸", "🌌"]],
  ["Nature", ["🌈", "🍀", "🌵", "🌸", "🍄", "🌊", "🔥", "❄️"]],
  ["Food", ["🍕", "🍩", "🍓", "🍉", "🧁", "🍜"]],
] as const;

export function emojiPicture(emoji: string, background: number) {
  const [, from, to] = backgrounds[background] ?? backgrounds[0];
  const { canvas, drawing } = circle();
  const fill = drawing.createLinearGradient(0, 0, size, size);
  fill.addColorStop(0, from);
  fill.addColorStop(1, to);
  drawing.fillStyle = fill;
  drawing.fillRect(0, 0, size, size);
  drawing.font = "200px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
  drawing.textAlign = "center";
  drawing.textBaseline = "middle";
  drawing.fillText(emoji, size / 2, size / 2 + 12);
  return canvas.toDataURL("image/png");
}

/** Draws a reward icon (an SVG on a gradient) as a profile picture. */
export async function iconPicture(svg: SVGSVGElement, colors: string[] = []) {
  const markup = svg.outerHTML
    .replace(/currentColor/g, "#ffffff")
    .replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup);
  await image.decode();
  const { canvas, drawing } = circle();
  const fill = drawing.createLinearGradient(0, 0, size, size);
  (colors.length ? colors : ["#6c5ce7", "#00cec9"]).forEach((color, i, all) =>
    fill.addColorStop(all.length > 1 ? i / (all.length - 1) : 0, color),
  );
  drawing.fillStyle = fill;
  drawing.fillRect(0, 0, size, size);
  drawing.drawImage(image, size * 0.25, size * 0.25, size * 0.5, size * 0.5);
  return canvas.toDataURL("image/png");
}

/** Built-in pictures, reward icons the learner owns, and a background picker. */
export function PictureGallery({
  icons,
  onPick,
}: {
  icons: ShopItem[];
  onPick: (picture: string) => void;
}) {
  const [background, setBackground] = useState(0);
  const [failed, setFailed] = useState("");
  return (
    <div className="stack picture-gallery">
      <div className="bar" role="radiogroup" aria-label="Picture background">
        {backgrounds.map(([name, from, to], index) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={background === index}
            aria-label={name + " background"}
            className="swatch"
            style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
            onClick={() => setBackground(index)}
          />
        ))}
      </div>
      {pictureGroups.map(([group, emojis]) => (
        <div key={group} className="stack">
          <span className="small muted">{group}</span>
          <div className="bar" aria-label={group + " pictures"}>
            {emojis.map((emoji) => (
              <Button
                key={emoji}
                className="picture-option"
                aria-label={"Picture " + emoji}
                style={
                  {
                    "--from": backgrounds[background][1],
                    "--to": backgrounds[background][2],
                  } as CSSProperties
                }
                onClick={() => onPick(emojiPicture(emoji, background))}
              >
                {emoji}
              </Button>
            ))}
          </div>
        </div>
      ))}
      {icons.length > 0 && (
        <div className="stack">
          <span className="small muted">Your reward icons</span>
          <div className="bar" aria-label="Reward icon pictures">
            {icons.map((icon) => (
              <button
                key={icon.id}
                type="button"
                className="picture-reward"
                aria-label={"Use " + icon.title + " as picture"}
                onClick={(event) => {
                  const svg = event.currentTarget.querySelector("svg");
                  if (svg)
                    void iconPicture(svg, icon.colors).then(onPick, () =>
                      setFailed("Could not draw that icon."),
                    );
                }}
              >
                <ProfileIcon item={icon} size={44} />
              </button>
            ))}
          </div>
        </div>
      )}
      {failed && <span role="alert">{failed}</span>}
    </div>
  );
}

/** Takes a square photo with the device camera. */
export function CameraCapture({
  onPhoto,
}: {
  onPhoto: (photo: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream>();
  const stop = () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = undefined;
    setOpen(false);
  };
  useEffect(() => stop, []);
  async function start() {
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error("This device has no camera access.");
      stream.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 720, height: 720 },
        audio: false,
      });
      setOpen(true);
      requestAnimationFrame(() => {
        if (video.current && stream.current) {
          video.current.srcObject = stream.current;
          void video.current.play();
        }
      });
    } catch (problem) {
      setError(
        problem instanceof Error && problem.name === "NotAllowedError"
          ? "Camera access was blocked. Allow the camera, then try again."
          : "No camera was found. Upload a photo instead.",
      );
    }
  }
  function capture() {
    const view = video.current;
    if (!view || !view.videoWidth) return;
    const { canvas, drawing } = circle();
    const side = Math.min(view.videoWidth, view.videoHeight);
    drawing.translate(size, 0);
    drawing.scale(-1, 1);
    drawing.drawImage(
      view,
      (view.videoWidth - side) / 2,
      (view.videoHeight - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
    onPhoto(canvas.toDataURL("image/webp", 0.9));
    stop();
  }
  return (
    <>
      {!open && (
        <Button onClick={() => void start()}>
          <Camera size={16} /> Take photo
        </Button>
      )}
      {open && (
        <div className="stack camera-capture">
          <video
            ref={video}
            className="camera-view"
            muted
            playsInline
            aria-label="Camera preview"
          />
          <div className="actions">
            <Button variant="primary" onClick={capture}>
              Capture
            </Button>
            <Button onClick={stop}>Cancel</Button>
          </div>
        </div>
      )}
      {error && <span role="alert">{error}</span>}
    </>
  );
}

/** Choose an owned frame, or build a custom one. */
export function FrameEditor({
  frames,
  frame,
  custom,
  anyColor,
  onChange,
}: {
  frames: ShopItem[];
  frame: string;
  custom: CustomFrame;
  anyColor: boolean;
  onChange: (frame: string, custom?: CustomFrame) => void;
}) {
  const options = [
    { id: "none", title: "No frame" },
    ...frames,
    { id: "custom", title: "Custom frame" },
  ];
  return (
    <fieldset className="stack frame-editor">
      <legend>Profile frame</legend>
      <div className="bar" role="radiogroup" aria-label="Profile frame">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={frame === option.id}
            className="frame-option"
            onClick={() => onChange(option.id)}
          >
            <span
              className={"frame-sample small frame-" + option.id}
              style={option.id === "custom" ? customStyle(custom) : undefined}
            />
            <span className="small">{option.title}</span>
          </button>
        ))}
      </div>
      {frame === "custom" && (
        <div className="split">
          <div className="field">
            Colour
            <div className="bar" role="radiogroup" aria-label="Frame colour">
              {frameColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  aria-checked={custom.color === color}
                  aria-label={"Frame colour " + color}
                  className="swatch"
                  style={{ background: color }}
                  onClick={() => onChange("custom", { ...custom, color })}
                />
              ))}
              <label
                className="swatch any-color"
                title={
                  anyColor
                    ? "Pick any colour"
                    : "Any colour is a Creator Tier feature"
                }
              >
                <input
                  type="color"
                  aria-label="Any frame colour"
                  disabled={!anyColor}
                  value={custom.color}
                  onChange={(event) =>
                    onChange("custom", { ...custom, color: event.target.value })
                  }
                />
              </label>
            </div>
          </div>
          <label className="field">
            Style
            <select
              value={custom.style}
              onChange={(event) =>
                onChange("custom", {
                  ...custom,
                  style: event.target.value as CustomFrame["style"],
                })
              }
            >
              {frameStyles.map((style) => (
                <option key={style}>{style}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Thickness · {custom.width}px
            <input
              type="range"
              min={2}
              max={8}
              value={custom.width}
              onChange={(event) =>
                onChange("custom", {
                  ...custom,
                  width: Number(event.target.value),
                })
              }
            />
          </label>
        </div>
      )}
    </fieldset>
  );
}

export const customStyle = (custom: CustomFrame): CSSProperties =>
  ({
    "--frame-color": custom.color,
    "--frame-width": custom.width + "px",
    "--frame-style": custom.style === "glow" ? "solid" : custom.style,
    "--frame-glow":
      custom.style === "glow" ? "0 0 14px " + custom.color : "none",
  }) as CSSProperties;
