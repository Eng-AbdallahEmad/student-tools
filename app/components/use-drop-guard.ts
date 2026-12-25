import { useEffect } from "react";

/**
 * A file dropped outside a drop area would open in the browser. The student
 * would lose the page, a running job or a result that is not saved yet, so such
 * a drop is ignored.
 */
export function useDropGuard() {
  useEffect(() => {
    const ignore = (event: Event) => event.preventDefault();
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);
}
