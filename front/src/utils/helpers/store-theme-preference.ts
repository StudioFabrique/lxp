import { themes } from "../../config/themes";

/** Mémorise le thème choisi par l'utilisateur : il sera repris au prochain chargement. */
export function storeThemePreference(theme: string, mode: "light" | "dark") {
  themes[mode] = theme;
  localStorage.setItem(`${mode}Theme`, theme);
  localStorage.setItem("activeTheme", mode);
  localStorage.setItem("themePreferenceSet", "true");
}
