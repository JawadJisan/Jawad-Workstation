import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";

export function WorkstreamFields({
  name,
  goal,
}: {
  name?: string;
  goal?: string;
}) {
  return (
    <>
      <TextField label="NAME" name="name" maxLength={80} defaultValue={name} />
      <TextAreaField
        label="GOAL"
        name="goal"
        rows={3}
        maxLength={1000}
        defaultValue={goal}
      />
    </>
  );
}
