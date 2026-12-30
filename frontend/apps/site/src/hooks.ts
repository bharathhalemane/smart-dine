import { useEffect } from "react";
import { site } from "./site";

/** Gives each page its own browser tab title. */
export const usePageTitle = (title?: string) => {
  useEffect(() => {
    document.title = title ? `${title} | ${site.name}` : `${site.name}: scan, order and pay at your table`;
  }, [title]);
};
