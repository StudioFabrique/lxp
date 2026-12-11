import { useContext } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ThemeContext } from "../../../store/ThemeProvider";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { profileApi } from "../api/profile.api";
import { profileKeys } from "../api/profile.keys";
import ThemeCatalogDrawer from "./theme-catalog-drawer";

type Props = { mode: "light" | "dark" | null; onClose: () => void };

/** Catalogue qui enregistre immédiatement le thème ajouté sur l'instance. */
export default function InstanceThemeCatalog({
  mode,
  onClose,
}: Readonly<Props>) {
  const { availableLightThemes, availableDarkThemes, setEnabledThemes } =
    useContext(ThemeContext);
  const queryClient = useQueryClient();
  const addTheme = useMutation({
    mutationFn: profileApi.mutations.addInstanceTheme,
    onSuccess: (settings) => {
      setEnabledThemes(settings.enabledThemes);
      // La configuration initiale renvoie les thèmes lus dans ce cache.
      queryClient.setQueryData(profileKeys.instanceSettings(), settings);
      toast.success("Le thème a été ajouté.");
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, "Le thème n’a pas pu être ajouté."));
    },
  });

  return (
    <ThemeCatalogDrawer
      mode={mode}
      enabledThemes={[...availableLightThemes, ...availableDarkThemes]}
      disabled={addTheme.isPending}
      onAdd={(theme) => addTheme.mutate(theme)}
      onClose={onClose}
    />
  );
}
