import { useContext, useState } from "react";
import { ThemeContext } from "../../store/ThemeProvider";
import { AuthContext } from "../../store/AuthProvider";
import ThemeFamilySection from "../profile/components/theme-family-section";
import InstanceThemeCatalog from "../profile/components/instance-theme-catalog";
import AuthOnboardingChatbot from "../auth/components/AuthOnboardingChatbot";

// Même texte à l'affichage de l'étape et en réponse à « Que dois-je faire à cette étape ? ».
const themeGuidance =
  "Choisissez l’apparence qui vous plaît : un thème clair et un thème sombre. Chaque choix s’applique tout de suite et reste modifiable depuis votre profil.";

export default function ThemeSelectionStep() {
  const { chooseTheme, availableLightThemes, availableDarkThemes } =
    useContext(ThemeContext);
  const { user } = useContext(AuthContext);
  // Seul le superadmin peut rendre un nouveau thème accessible à l'instance.
  const canAddThemes = user?.roles?.[0]?.rank === 0;
  const [drawerMode, setDrawerMode] = useState<"light" | "dark" | null>(null);
  const [selectedThemes, setSelectedThemes] = useState(() => ({
    light: localStorage.getItem("lightTheme") ?? "classic",
    dark: localStorage.getItem("darkTheme") ?? "classic-dark",
  }));

  return (
    <div className="@container space-y-4 px-1 py-1">
      <div>
        <h1 className="text-2xl font-bold">Choisissez votre thème</h1>
        <AuthOnboardingChatbot
          introduction={false}
          compact
          message={themeGuidance}
          help={{
            action: themeGuidance,
            next: "Quand vos thèmes vous conviennent, utilisez le bouton Continuer en bas de l’étape.",
          }}
        />
      </div>
      {(
        [
          ["light", "Thèmes clairs", availableLightThemes],
          ["dark", "Thèmes sombres", availableDarkThemes],
        ] as const
      ).map(([mode, label, themeList]) => (
        <ThemeFamilySection
          key={mode}
          header={<h2 className="mb-2 text-sm font-bold">{label}</h2>}
          themes={themeList}
          selectedTheme={selectedThemes[mode]}
          gridClassName="grid-cols-2 @md:grid-cols-3"
          // Deux rangées pleines, tuile « Ajouter » comprise.
          visibleCount={canAddThemes ? 5 : 6}
          onApply={(themeName) => {
            chooseTheme(themeName, mode);
            setSelectedThemes((current) => ({
              ...current,
              [mode]: themeName,
            }));
          }}
          onAdd={canAddThemes ? () => setDrawerMode(mode) : undefined}
          isAddOpen={drawerMode === mode}
        />
      ))}
      {canAddThemes && (
        <InstanceThemeCatalog
          mode={drawerMode}
          onClose={() => setDrawerMode(null)}
        />
      )}
    </div>
  );
}
