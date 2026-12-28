import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { Button } from "./components/ui/button";
import "./index.css";

function Pages() {
  const [light, setLight] = useState(localStorage.theme === "light");
  return (
    <div className={light ? "" : "dark"}>
      <div className="min-h-screen bg-background text-foreground">
        <App
          settings={
            <Button
              variant="ghost"
              onClick={() => {
                localStorage.theme = light ? "dark" : "light";
                setLight(!light);
              }}
            >
              Switch to {light ? "dark" : "light"} theme
            </Button>
          }
        />
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing root element");
createRoot(root).render(
  <StrictMode>
    <Pages />
  </StrictMode>,
);
