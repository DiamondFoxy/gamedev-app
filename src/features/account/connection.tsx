import { Card } from "../../components/ui";
import { localAvailable } from "./provider";
import { useSession } from "./session";
export function ConnectionStatus() {
  const signedIn = useSession((state) => Boolean(state.user));
  return (
    <Card>
      <h2>Device storage</h2>
      <p>
        {localAvailable
          ? "SQLite on this device"
          : "Guest progress in this browser"}
      </p>
      <p>{signedIn ? "Signed in locally" : "Guest mode"}</p>
    </Card>
  );
}
