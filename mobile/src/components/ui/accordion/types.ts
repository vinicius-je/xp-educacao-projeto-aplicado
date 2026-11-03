type AccordionTheme = {
  backgroundColor: string;
  borderColor: string;
  headlineColor: string;
  subtitleColor: string;
  iconColor: string;
  pressedBackground?: string;
};

type AccordionIcons = "chevron" | "cross";
type AccordionType = "single" | "multiple";

type AccordionContextType = {
  openItems: ReadonlySet<string>;
  toggleItem: (id: string) => void;
  theme: AccordionTheme;
  spacing: number;
};

type AccordionProps = {
  children: React.ReactNode;
  type?: AccordionType;
  theme?: AccordionTheme;
  spacing?: number;
  /** Itens abertos (modo controlado). */
  value?: readonly string[];
  /** Itens abertos no início (modo não controlado). */
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
};

type AccordionItemProps = {
  children: React.ReactNode;
  value: string;
  icon?: AccordionIcons;
  isLast?: boolean;
};

type AccordionTriggerProps = {
  children: React.ReactNode;
  /** Texto lido pelo leitor de tela; o estado aberto/fechado é anunciado à parte. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

type AccordionContentProps = {
  children: React.ReactNode;
};

export type {
  AccordionContentProps,
  AccordionContextType,
  AccordionIcons,
  AccordionItemProps,
  AccordionProps,
  AccordionTheme,
  AccordionTriggerProps,
  AccordionType,
};
