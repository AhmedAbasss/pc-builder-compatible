import type { PowerReport } from "../power";
import type { Note, NoteCode } from "../types";

/** One language. `{name}` placeholders in a note's template are filled from its `vars`. */
export type Messages = {
  notes: Record<NoteCode, string>;
  power: Record<PowerReport["rows"][number]["part"], string>;
};

export const formatNote = (note: Pick<Note, "code" | "vars">, messages: Messages) =>
  messages.notes[note.code].replace(/\{(\w+)\}/g, (placeholder, name: string) => String(note.vars?.[name] ?? placeholder));

export const powerRowLabel = (row: PowerReport["rows"][number], messages: Messages) => messages.power[row.part];
