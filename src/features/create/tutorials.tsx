import { useState } from "react";
import { Link } from "react-router-dom";
import { Card, Heading, Status } from "../../components/ui";

const tutorials = [
  {
    title: "Make the player jump higher",
    steps: [
      "Open Create and choose Platformer.",
      "Select the Jump node and increase Jump height in the inspector.",
      "Press Play, focus the scene and press Space. Compare the jump with the earlier height.",
    ],
    question: "Which node changes how high the player jumps?",
    choices: ["Add Score", "Jump", "On Collision"],
    answer: 1,
  },
  {
    title: "Score points when you collect a coin",
    steps: [
      "Open the Top-down collector template.",
      "Add a coin from Assets. Find On Collision and Add Score in the graph.",
      "Connect On Collision to Add Score, then press Play and move the player into the coin.",
    ],
    question:
      "Which event should trigger Add Score when the player touches a coin?",
    choices: ["On Collision", "On Start", "On Click"],
    answer: 0,
  },
  {
    title: "Export a clicker game to the Web",
    steps: [
      "Open the Clicker template and press Play.",
      "Click the scene and check whether the score increases. Change Add Score to award more points per click.",
      "Choose Export to Web, extract the ZIP, and open index.html in a browser.",
    ],
    question: "Which file starts the exported game?",
    choices: ["settings.json", "game.gdproj", "index.html"],
    answer: 2,
  },
];

export default function VisualTutorials() {
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  return (
    <div className="stack">
      <Heading
        title="Visual scripting tutorials"
        subtitle="Build, test, and share your first no-code game."
      />
      <Link className="button primary" to="/create">
        Open Create
      </Link>
      {tutorials.map((tutorial) => (
        <Card key={tutorial.title} className="stack">
          <h2>{tutorial.title}</h2>
          <ol>
            {tutorial.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <fieldset>
            <legend>{tutorial.question}</legend>
            {tutorial.choices.map((choice, index) => (
              <label key={choice} className="bar">
                <input
                  type="radio"
                  name={tutorial.title}
                  checked={choices[tutorial.title] === index}
                  onChange={() => {
                    setChoices((current) => ({
                      ...current,
                      [tutorial.title]: index,
                    }));
                    setChecked((current) => ({
                      ...current,
                      [tutorial.title]: false,
                    }));
                  }}
                />{" "}
                {choice}
              </label>
            ))}
          </fieldset>
          <button
            className="button"
            disabled={choices[tutorial.title] === undefined}
            onClick={() =>
              setChecked((current) => ({ ...current, [tutorial.title]: true }))
            }
          >
            Check answer
          </button>
          {checked[tutorial.title] && (
            <Status>
              {choices[tutorial.title] === tutorial.answer
                ? "Correct."
                : "Try again after reviewing the steps."}
            </Status>
          )}
        </Card>
      ))}
    </div>
  );
}
