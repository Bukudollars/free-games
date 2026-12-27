import { Maximize, Minimize } from "lucide-react";
import { type SyntheticEvent, useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";

export function useGameDialog(close: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const ownsFullscreen = useRef(false);
  function exit() {
    setExpanded(false);
    if (ownsFullscreen.current && document.fullscreenElement === document.documentElement) {
      void document.exitFullscreen();
    }
    ownsFullscreen.current = false;
  }
  useEffect(() => {
    ref.current?.showModal();
    function sync() {
      if (ownsFullscreen.current && !document.fullscreenElement) {
        ownsFullscreen.current = false;
        setExpanded(false);
      }
    }
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      if (ownsFullscreen.current && document.fullscreenElement === document.documentElement)
        void document.exitFullscreen();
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
      <Button variant="ghost" size="icon-sm" title={label} aria-label={label} onClick={toggle}>
        {expanded ? <Minimize /> : <Maximize />}
      </Button>
    ),
  };
}
