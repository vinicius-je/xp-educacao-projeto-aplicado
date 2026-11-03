import { Cores } from "@/constants/theme";

export const AccordionThemes = {
  // Adaptado: tema padrão com os tokens do app (src/constants/theme.ts)
  app: {
    backgroundColor: Cores.superficie,
    borderColor: Cores.borda,
    headlineColor: Cores.texto,
    subtitleColor: Cores.textoSecundario,
    iconColor: Cores.textoSecundario,
    pressedBackground: Cores.fundo,
  },
  light: {
    backgroundColor: "#ffffff",
    borderColor: "#e4e4e7",
    headlineColor: "#09090b",
    subtitleColor: "#71717a",
    iconColor: "#71717a",
  },
  dark: {
    backgroundColor: "#18181b",
    borderColor: "#27272a",
    headlineColor: "#fafafa",
    subtitleColor: "#a1a1aa",
    iconColor: "#a1a1aa",
  },
  ocean: {
    backgroundColor: "#0c4a6e",
    borderColor: "#075985",
    headlineColor: "#e0f2fe",
    subtitleColor: "#7dd3fc",
    iconColor: "#7dd3fc",
  },
  sunset: {
    backgroundColor: "#7c2d12",
    borderColor: "#9a3412",
    headlineColor: "#fed7aa",
    subtitleColor: "#fdba74",
    iconColor: "#fdba74",
    pressedBackground: "#9a3412",
  },
} as const;
