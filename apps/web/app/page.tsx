"use client";

import { GermanProvider, Horen, Sprechen } from "@edwinfom/german-ui";
import "@edwinfom/german-ui/styles.css";

export default function Home() {
  return (
    <GermanProvider config={{ theme: "dark", defaultLevel: "B1" }}>
      <main style={{ 
        display: "flex", 
        flexDirection: "column",
        alignItems: "center", 
        justifyContent: "center", 
        minHeight: "100vh",
        padding: "40px 24px",
        gap: "32px",
      }}>
        <Horen
          text="Zwei Kaffee bitte. Akzent: Wien."
          level="B1"
          accent="AT-VIE"
          showAccentSelector
          showProsodyControl
        />

        <Horen
          text="Ich möchte einen Apfel, bitte."
          level="A2"
          accent="DE-HD"
          speeds={[0.5, 0.8, 1.0, 1.2, 1.5]}
          showProsodyControl
        />

        <Horen
          level="B2"
          accent="CH-ZH"
          hideSpeedControl
          style={{ "--gdk-accent-primary": "#10b981" } as React.CSSProperties}
          dialogs={[
            { speaker: "Kellner", text: "Grüezi, was darf's si?" },
            { speaker: "Gast", text: "Ich hätti gern es Kafi." },
            { speaker: "Kellner", text: "Gern. Süst no öpis?" },
            { speaker: "Gast", text: "Nei danke, das isch alles." }
          ]}
        />

        <Sprechen
          targetText="Ich möchte einen Apfel."
          level="A2"
          accent="DE-HD"
        />
      </main>
    </GermanProvider>
  );
}
