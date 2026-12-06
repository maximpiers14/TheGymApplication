import { useEffect, useState } from "react";
import BarbellBuilder from "../components/BarbellBuilder";
import { useSettings } from "../db/settings";
import { BackLink } from "../ui/navigation";

export default function PlateCalculator() {
  const settings = useSettings();
  const [barbell, setBarbell] = useState(null);

  // Start with your default bar once settings are loaded, and reset if the unit changes.
  useEffect(() => {
    if (settings) setBarbell({ barWeight: settings.defaultBar, plates: [] });
  }, [settings?.unit]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!settings || !barbell) return null;

  return (
    <section>
      <BackLink to="/workout">‹ Back</BackLink>
      <h1>Plate calculator</h1>
      <BarbellBuilder value={barbell} onChange={setBarbell} settings={settings} />
    </section>
  );
}
