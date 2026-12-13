import { Slot } from "../../components/ui";
import { InlinePhoto, useDraftValue, type Target } from "./inline";

export function EditorPhoto({
  target,
  name,
  size,
  src,
}: {
  target: Target;
  name: string;
  size: string;
  src?: string;
}) {
  const image = useDraftValue(target, src);
  return (
    <>
      <Slot name={name} size={size} src={image} />
      <InlinePhoto target={target} size={size} />
    </>
  );
}
