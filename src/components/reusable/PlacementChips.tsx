import React from "react";
import { placement as placementOptions, Placement } from "../../db/dbTypes";
import ChoiceChips from "./ChoiceChips";

type Props = {
  label?: string;
  value: Placement;
  onChange: (p: Placement) => void;
};

const OPTIONS = placementOptions.map(({ id, name }) => ({
  value: id as Placement,
  label: name,
}));

/** Wybór lokalizacji (Zapasy / Apteczka / Plecak) jako chipy. */
export default function PlacementChips({
  label = "Lokalizacja",
  value,
  onChange,
}: Props) {
  return (
    <ChoiceChips
      label={label}
      options={OPTIONS}
      value={value}
      onChange={onChange}
    />
  );
}
