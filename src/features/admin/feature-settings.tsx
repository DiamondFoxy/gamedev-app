import { useState } from "react";
import { Button, Card, Status } from "../../components/ui";
import { useInlineEditor } from "./inline";
export type Feature = { route: string; hidden: boolean };
export const editorRoutes = [
  ["/paths", "Tutorials"],
  ["/glossary", "Glossary"],
  ["/engine", "Engine Connect"],
  ["/rewards", "Rewards"],
  ["/rewards#shop", "Gem Shop"],
  ["/pro", "Creator Tier"],
  ["/code-lab", "Code Lab"],
] as const;
export function FeatureSettings({
  configured = [],
}: {
  configured?: Feature[];
}) {
  const editor = useInlineEditor();
  const draft = editor?.drafts.find(
    (item) => item.scope === "app" && item.item === "app",
  )?.patch.navigation as Feature[] | undefined;
  const navigation = draft ?? configured;
  const routes = [
    ...navigation,
    ...editorRoutes
      .filter(([route]) => !navigation.some((item) => item.route === route))
      .map(([route]) => ({ route, hidden: false })),
  ];
  const [message, setMessage] = useState("");
  function save(next: Feature[]) {
    void editor
      ?.save({ scope: "app", item: "app", field: "navigation" }, next)
      .catch((error) => setMessage(error.message));
  }
  if (!editor || editor.preview) return null;
  return (
    <Card className="stack">
      <h2>Feature visibility and order</h2>
      {routes.map((item, i) => (
        <div className="bar" key={item.route}>
          <label>
            <input
              type="checkbox"
              checked={!item.hidden}
              onChange={() =>
                save(
                  routes.map((row) =>
                    row === item ? { ...row, hidden: !row.hidden } : row,
                  ),
                )
              }
            />{" "}
            {editorRoutes.find(([route]) => route === item.route)?.[1]}
          </label>
          <Button
            disabled={!i}
            onClick={() => {
              const reordered = [...routes];
              [reordered[i - 1], reordered[i]] = [
                reordered[i],
                reordered[i - 1],
              ];
              save(reordered);
            }}
          >
            Move up
          </Button>
        </div>
      ))}
      {message && <Status error>{message}</Status>}
    </Card>
  );
}
