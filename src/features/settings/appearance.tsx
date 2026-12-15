import { useState } from "react";
import { Button, Card, Status } from "../../components/ui";
import { usePreferences } from "../../lib/preferences";
import { saveExport, resizePhoto, useContent } from "../admin/local-data";
import { useInlineEditor } from "../admin/inline";
import { useOwnedRewards } from "../rewards/earned";
import {
  appearanceDefaults,
  availableTheme,
  channels,
  customTheme,
  failures,
  presets,
  mixSlice,
  publishedThemes,
  sliceSource,
  slices,
  type Palette,
  type Theme,
} from "./themes";
const sections = [
  "Home",
  "Tutorials",
  "Glossary",
  "Engine Connect",
  "Rewards",
  "Creator Tier",
  "Code Lab",
];
export function AppearanceControls({
  pro,
  admin = false,
  defaultTheme,
}: {
  pro: boolean;
  admin?: boolean;
  defaultTheme: string;
}) {
  const editor = useInlineEditor();
  const { preferences, set } = usePreferences();
  const appearance = { ...appearanceDefaults, ...preferences.appearance };
  const themes = [
    ...presets,
    ...publishedThemes(useContent().data?.content.themes),
    ...appearance.custom,
  ];
  const { owned } = useOwnedRewards();
  const [draft, setDraft] = useState<Theme>();
  const [message, setMessage] = useState("");
  const [fault, setFault] = useState(false);
  const order = [...new Set([...appearance.order, ...sections])];
  function update(patch: Partial<typeof appearance>) {
    set({ appearance: { ...appearance, ...patch } });
  }
  function inform(text: string, error = false) {
    setMessage(text);
    setFault(error);
  }
  function edit(theme: Theme, duplicate = false) {
    setDraft(
      duplicate || !appearance.custom.some((item) => item.id === theme.id)
        ? {
            ...customTheme(theme),
            name: theme.name + (duplicate ? " copy" : " custom"),
          }
        : { ...theme },
    );
  }
  function saveTheme() {
    if (!draft || !draft.name.trim()) {
      inform("Enter a theme name.", true);
      return;
    }
    const next = { ...draft, name: draft.name.trim() };
    const exists = appearance.custom.some((item) => item.id === next.id);
    update({
      custom: exists
        ? appearance.custom.map((item) => (item.id === next.id ? next : item))
        : [...appearance.custom, next],
      selected: next.id,
      scheme: "preset",
    });
    setDraft(undefined);
    inform("Theme saved.");
  }
  const warning = draft ? failures(draft.colors) : [];
  return (
    <Card className="stack">
      <h2>Appearance</h2>
      <div className="theme-grid">
        {themes.map((theme) => {
          const allowed = availableTheme(theme, pro, owned);
          return (
            <Button
              key={theme.id}
              className="theme-preview"
              title={
                allowed
                  ? theme.name
                  : theme.name +
                    (theme.reward ? " · unlock in Rewards" : " · Creator Tier")
              }
              disabled={!allowed}
              aria-pressed={(appearance.selected || defaultTheme) === theme.id}
              style={{
                background: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.secondary,
              }}
              onClick={() => update({ selected: theme.id, scheme: "preset" })}
            >
              <span className="theme-samples">
                {["primary", "accent", "cards"].map((name) => (
                  <i
                    key={name}
                    style={{ background: theme.colors[name as keyof Palette] }}
                  />
                ))}
              </span>
              <span>
                {theme.name}
                {allowed ? "" : theme.reward ? " · Rewards" : " · Creator Tier"}
              </span>
            </Button>
          );
        })}
      </div>
      <label className="bar">
        <input
          type="checkbox"
          checked={preferences.theme === "studio"}
          onChange={(event) => {
            set({
              theme: event.target.checked ? "studio" : "dark",
              appearance: { ...appearance, selected: "", scheme: "preset" },
            });
          }}
        />{" "}
        Studio layout
      </label>
      <div className="split">
        <label className="field">
          Color mode
          <select
            value={appearance.scheme}
            onChange={(event) => update({ scheme: event.target.value })}
          >
            <option value="preset">Use theme</option>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">Follow system</option>
          </select>
        </label>
        <label className="field">
          Text size · {appearance.textSize}%
          <input
            type="range"
            min={90}
            max={130}
            value={appearance.textSize}
            onChange={(event) =>
              update({ textSize: Number(event.target.value) })
            }
          />
        </label>
      </div>
      <fieldset disabled={!pro} className="stack">
        <legend>
          Creator Tier appearance controls
          {pro ? "" : " · upgrade to mix themes and pick any colour"}
        </legend>
        <div className="actions">
          <Button
            onClick={() =>
              edit(
                themes.find(
                  (theme) => theme.id === (appearance.selected || defaultTheme),
                ) ?? presets[0],
              )
            }
          >
            Edit custom theme
          </Button>
          <Button
            onClick={() =>
              setDraft({
                ...customTheme(
                  themes.find(
                    (theme) =>
                      theme.id === (appearance.selected || defaultTheme),
                  ) ?? presets[0],
                ),
                name: "My mix",
              })
            }
          >
            Mix themes
          </Button>
          <label className="button">
            Import theme
            <input
              type="file"
              hidden
              aria-label="Import theme"
              accept=".json,application/json"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file && pro)
                  void (async () => {
                    try {
                      if (file.size > 200_000)
                        throw Error("The theme file is too large.");
                      setDraft(customTheme(JSON.parse(await file.text())));
                    } catch (error) {
                      inform(
                        error instanceof Error
                          ? error.message
                          : "Invalid theme file.",
                        true,
                      );
                    }
                  })();
                event.target.value = "";
              }}
            />
          </label>
        </div>
        {appearance.custom.map((theme) => (
          <div className="row list-item" key={theme.id}>
            <span>{theme.name}</span>
            <div className="bar">
              <Button onClick={() => edit(theme)}>Rename or edit</Button>
              <Button onClick={() => edit(theme, true)}>Duplicate</Button>
              <Button
                onClick={() =>
                  void saveExport("theme", JSON.stringify(theme, null, 2)).then(
                    (saved) => {
                      if (saved) inform("Theme saved to a file.");
                    },
                    (error) => inform(error.message, true),
                  )
                }
              >
                Export theme
              </Button>
              <Button
                onClick={() =>
                  update({
                    custom: appearance.custom.filter(
                      (item) => item.id !== theme.id,
                    ),
                    selected:
                      appearance.selected === theme.id
                        ? ""
                        : appearance.selected,
                  })
                }
              >
                Delete theme
              </Button>
            </div>
          </div>
        ))}
        {draft && (
          <div className="stack">
            <label className="field">
              Theme name
              <input
                maxLength={64}
                value={draft.name}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
              />
            </label>
            <h3>Mix and match</h3>
            <p className="small muted">
              Take each part from any theme, then fine-tune single colours
              below.
            </p>
            <div className="split theme-mixer">
              {slices.map(([slice, label, parts]) => (
                <label key={slice} className="field">
                  {label}
                  <span className="bar">
                    <span className="theme-samples" aria-hidden>
                      {parts.map((part) => (
                        <i
                          key={part}
                          style={{ background: draft.colors[part] }}
                        />
                      ))}
                    </span>
                    <select
                      aria-label={label + " from theme"}
                      value={sliceSource(draft.colors, slice, themes) ?? ""}
                      onChange={(event) => {
                        const from = themes.find(
                          (theme) => theme.id === event.target.value,
                        );
                        if (from)
                          setDraft({
                            ...draft,
                            colors: mixSlice(draft.colors, slice, from.colors),
                          });
                      }}
                    >
                      <option value="">Custom colours</option>
                      {themes.map((theme) => (
                        <option key={theme.id} value={theme.id}>
                          {theme.name}
                        </option>
                      ))}
                    </select>
                  </span>
                </label>
              ))}
            </div>
            <h3>Colours</h3>
            <div className="split">
              {channels.map((channel) => (
                <label key={channel} className="field">
                  {channel}
                  <input
                    type="color"
                    value={draft.colors[channel]}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        colors: {
                          ...draft.colors,
                          [channel]: event.target.value,
                        },
                      })
                    }
                  />
                </label>
              ))}
            </div>
            <div
              className="theme-preview"
              style={{
                background: draft.colors.background,
                color: draft.colors.text,
                borderColor: draft.colors.secondary,
              }}
            >
              Theme preview{" "}
              <span style={{ color: draft.colors.muted }}>Muted text</span>
              <b style={{ background: draft.colors.primary, color: "#fff" }}>
                Primary
              </b>
            </div>
            <Status error={Boolean(warning.length)}>
              {warning.length
                ? "WCAG AA contrast warning · " + warning.join(", ")
                : "Text and muted text meet the 4.5:1 contrast target on the main surfaces."}
            </Status>
            <div className="actions">
              <Button variant="primary" onClick={saveTheme}>
                Save custom theme
              </Button>
              {admin && (
                <Button
                  disabled={!editor || !draft.name.trim()}
                  title={
                    editor
                      ? "Adds this theme for every learner"
                      : "Turn on edit mode to publish themes"
                  }
                  onClick={() => {
                    if (!editor) return;
                    void editor
                      .save(
                        { scope: "themes", item: "themes", field: draft.id },
                        {
                          name: draft.name.trim(),
                          colors: draft.colors,
                          free: true,
                        },
                      )
                      .then(
                        () =>
                          inform(
                            "Theme added to the draft. Publish your changes to share it with everyone.",
                          ),
                        (error) => inform(error.message, true),
                      );
                  }}
                >
                  Publish for everyone
                </Button>
              )}
              <Button onClick={() => setDraft(undefined)}>Cancel</Button>
            </div>
          </div>
        )}
        <div className="split">
          {(
            [
              ["corner", "Corner roundness", ["sharp", "medium", "round"]],
              [
                "font",
                "Font family",
                ["Inter", "Poppins", "Segoe UI", "OpenDyslexic", "System"],
              ],
              [
                "density",
                "Layout density",
                ["compact", "comfortable", "spacious"],
              ],
              ["side", "Sidebar position", ["left", "right"]],
              ["backgroundMode", "Background", ["solid", "gradient", "image"]],
              [
                "editorTheme",
                "Code editor theme",
                ["Dark+", "Monokai", "GitHub Light", "Dracula"],
              ],
              ["motion", "Animations", ["full", "reduced", "off"]],
            ] as const
          ).map(([field, label, choices]) => (
            <label className="field" key={field}>
              {label}
              <select
                value={appearance[field]}
                onChange={(event) => update({ [field]: event.target.value })}
              >
                {choices.map((choice) => (
                  <option key={choice}>{choice}</option>
                ))}
              </select>
            </label>
          ))}
          {(
            [
              ["icons", "Sidebar icons only"],
              ["highContrast", "High contrast"],
              ["bigTargets", "Bigger click targets"],
              ["dyslexia", "Dyslexia-friendly type"],
            ] as const
          ).map(([field, label]) => (
            <label className="bar" key={field}>
              <input
                type="checkbox"
                checked={appearance[field]}
                onChange={(event) => update({ [field]: event.target.checked })}
              />
              {label}
            </label>
          ))}
          <label className="field">
            Code font · {appearance.editorSize}px
            <input
              type="range"
              min={12}
              max={28}
              value={appearance.editorSize}
              onChange={(event) =>
                update({ editorSize: Number(event.target.value) })
              }
            />
          </label>
          {appearance.backgroundMode === "gradient" && (
            <label className="field">
              Gradient end color
              <input
                type="color"
                value={appearance.gradient}
                onChange={(event) => update({ gradient: event.target.value })}
              />
            </label>
          )}
          {appearance.backgroundMode === "image" && (
            <>
              <label className="field">
                Background image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file)
                      void resizePhoto(file, "1200×800").then(
                        (backgroundImage) => update({ backgroundImage }),
                        (error) => inform(error.message, true),
                      );
                  }}
                />
              </label>
              <label className="field">
                Image blur · {appearance.blur}px
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={appearance.blur}
                  onChange={(event) =>
                    update({ blur: Number(event.target.value) })
                  }
                />
              </label>
              <label className="field">
                Image dim · {appearance.dim}%
                <input
                  type="range"
                  min={0}
                  max={95}
                  value={appearance.dim}
                  onChange={(event) =>
                    update({ dim: Number(event.target.value) })
                  }
                />
              </label>
            </>
          )}
        </div>
        <h3>Sidebar items</h3>
        {order.map((item, index) => (
          <div key={item} className="row list-item">
            <label>
              <input
                type="checkbox"
                checked={!appearance.hidden.includes(item)}
                onChange={(event) =>
                  update({
                    hidden: event.target.checked
                      ? appearance.hidden.filter((name) => name !== item)
                      : [...appearance.hidden, item],
                  })
                }
              />{" "}
              {item}
            </label>
            <Button
              disabled={!index}
              onClick={() => {
                const next = [...order];
                [next[index - 1], next[index]] = [next[index], next[index - 1]];
                update({ order: next });
              }}
            >
              Move up
            </Button>
          </div>
        ))}
      </fieldset>
      <Button
        onClick={() =>
          set({
            appearance: { ...appearanceDefaults, custom: appearance.custom },
            theme: "dark",
          })
        }
      >
        Reset to default
      </Button>
      {message && <Status error={fault}>{message}</Status>}
    </Card>
  );
}
