import { Slot } from "../../components/ui";
import { InlinePhoto, useDraftValue, type Target } from "./inline";

export function EditorPhoto({
  target,
  name,
  size,
  src,
  alt,
}: {
  target: Target;
  name: string;
  size: string;
  src?: string;
  alt?: string;
}) {
  const image = useDraftValue(target, src);
  return (
    <>
      <Slot name={name} size={size} src={image} alt={alt} />
      <InlinePhoto target={target} size={size} />
    </>
  );
}
