import { useSyncExternalStore } from "react";
import { getTheme } from "../suite/suite";

const subscribe = (onChange) => {
  window.addEventListener("suite-theme", onChange);
  return () => window.removeEventListener("suite-theme", onChange);
};

/** "dark" or "light", kept up to date when someone switches it in the dock. */
export const useSuiteTheme = () => useSyncExternalStore(subscribe, getTheme);
