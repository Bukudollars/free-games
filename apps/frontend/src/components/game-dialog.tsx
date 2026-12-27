import { Maximize, Minimize } from "lucide-react";
import { type SyntheticEvent, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./ui/button";

export function useGameDialog(close: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const ownsFullscreen = useRef(false);
  function exit() {
    if (ownsFullscreen.current && document.fullscreenElement === document.documentElement) {
      // Let fullscreenchange commit the smaller layout once the browser has exited.
      void document.exitFullscreen().catch(() => {
        if (!document.fullscreenElement) setExpanded(false);
      });
      return;
    }
    ownsFullscreen.current = false;
    setExpanded(false);
  }
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const position = { left: window.scrollX, top: window.scrollY, behavior: "instant" as const };
    const restore = () => window.scrollTo(position);
    dialog.showModal();
    function sync() {
      if (!ownsFullscreen.current) return;
      if (document.fullscreenElement !== document.documentElement) {
        ownsFullscreen.current = false;
        setExpanded(false);
      }
      restore();
    }
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      dialog.close();
      if (ownsFullscreen.current && document.fullscreenElement === document.documentElement) {
        void document.exitFullscreen().then(restore, restore);
      }
      ownsFullscreen.current = false;
      restore();
    };
  }, []);
  async function toggle() {
    if (expanded) {
      exit();
      return;
    }
    // A modal dialog cannot itself request fullscreen. Expand the document
    // and keep the dialog in the top layer, with a CSS fallback on mobile.
    setExpanded(true);
    if (!document.fullscreenEnabled || document.fullscreenElement) return;
    ownsFullscreen.current = true;
    try {
      await document.documentElement.requestFullscreen();
      if (!ref.current || !ownsFullscreen.current) {
        if (document.fullscreenElement === document.documentElement)
          await document.exitFullscreen();
      }
    } catch {
      ownsFullscreen.current = false;
    }
  }
  function onCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    if (expanded) exit();
    else close();
  }
  const label = expanded ? "Exit fullscreen" : "Enter fullscreen";
  return {
    dialogProps: { ref, onCancel, "data-fullscreen": expanded },
    fullscreenButton: (
      <Button
        data-testid="game-fullscreen"
        variant="ghost"
        size="icon-sm"
        title={label}
        aria-label={label}
        onClick={toggle}
      >
        {expanded ? <Minimize /> : <Maximize />}
      </Button>
    ),
  };
}
