import type { ComponentProps } from "react";

import { Cores } from "@/constants/theme";
import type { Feather } from "@expo/vector-icons";

import type { IAlertPalette, TAlertTheme, TAlertVariant } from "./types";

const ALERT_THEME: Record<TAlertTheme, Record<TAlertVariant, IAlertPalette>> = {
  dark: {
    default: {
      bg: "#18181B",
      border: "rgba(255,255,255,0.08)",
      icon: "#D4D4D8",
      iconBg: "rgba(255,255,255,0.08)",
      title: "#FAFAFA",
      description: "#A1A1AA",
    },
    destructive: {
      bg: "#1F1315",
      border: "rgba(248,113,113,0.22)",
      icon: "#F87171",
      iconBg: "rgba(248,113,113,0.14)",
      title: "#FECACA",
      description: "#E7A8A8",
    },
    success: {
      bg: "#12211A",
      border: "rgba(74,222,128,0.22)",
      icon: "#4ADE80",
      iconBg: "rgba(74,222,128,0.14)",
      title: "#BBF7D0",
      description: "#9CC7AC",
    },
    warning: {
      bg: "#221B0F",
      border: "rgba(251,191,36,0.24)",
      icon: "#FBBF24",
      iconBg: "rgba(251,191,36,0.14)",
      title: "#FDE68A",
      description: "#CBB98C",
    },
  },
  // Adaptado: paleta clara usa os tokens do app (src/constants/theme.ts)
  light: {
    default: {
      bg: Cores.fundoPrimaria,
      border: Cores.fundoPrimaria,
      icon: Cores.primaria,
      iconBg: Cores.superficie,
      title: Cores.texto,
      description: Cores.texto,
    },
    destructive: {
      bg: Cores.fundoPerigo,
      border: Cores.fundoPerigo,
      icon: Cores.perigo,
      iconBg: Cores.superficie,
      title: Cores.perigo,
      description: Cores.perigo,
    },
    success: {
      bg: Cores.fundoSucesso,
      border: Cores.fundoSucesso,
      icon: Cores.sucesso,
      iconBg: Cores.superficie,
      title: Cores.sucesso,
      description: Cores.sucesso,
    },
    warning: {
      bg: Cores.fundoAlerta,
      border: Cores.fundoAlerta,
      icon: Cores.alerta,
      iconBg: Cores.superficie,
      title: Cores.alerta,
      description: Cores.alerta,
    },
  },
};

const ALERT_VARIANT_ICON: Record<
  TAlertVariant,
  ComponentProps<typeof Feather>["name"]
> = {
  default: "info",
  destructive: "alert-triangle",
  success: "check-circle",
  warning: "alert-triangle",
};

export { ALERT_THEME, ALERT_VARIANT_ICON };
