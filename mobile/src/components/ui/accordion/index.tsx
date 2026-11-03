/**
 * Accordion da Reacticx (molecules/accordion), adaptado para formulários:
 * - conteúdo fechado é desmontado, em vez de medido uma única vez: a altura acompanha
 *   campos que mudam (mensagens de erro, itens adicionados) sem cortar nada;
 * - modo controlado (`value`/`onValueChange`) para abrir por código os itens com erro;
 * - sem blur, sem "pop" e sem háptico; transições curtas que respeitam o movimento
 *   reduzido do sistema (padrão do Reanimated);
 * - gatilho com papel de botão, estado `expanded` e área de toque de 48 dp.
 */
import { Ionicons } from "@expo/vector-icons";
import React, {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  type ReactElement,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { ALTURA_TOQUE, Duracao, Espaco, Raio } from "@/constants/theme";
import { AccordionThemes } from "./presets";
import type {
  AccordionContentProps,
  AccordionContextType,
  AccordionItemProps,
  AccordionProps,
  AccordionTriggerProps,
} from "./types";

const AccordionContext = createContext<AccordionContextType | null>(null);
const AccordionItemContext = createContext<{
  value: string;
  isOpen: boolean;
  icon: "chevron" | "cross";
} | null>(null);

const transicaoLayout = LinearTransition.duration(Duracao.normal);

const useAccordionContext = () => {
  const context = useContext(AccordionContext);
  if (!context)
    throw new Error("Accordion components must be used within Accordion");
  return context;
};

const useAccordionItemContext = () => {
  const context = useContext(AccordionItemContext);
  if (!context) throw new Error("Trigger and Content must be within Item");
  return context;
};

const ChevronIcon = ({ isOpen }: { isOpen: boolean }) => {
  const { theme } = useAccordionContext();
  const rotation = useSharedValue<number>(isOpen ? 180 : 0);

  useEffect(() => {
    rotation.set(withTiming(isOpen ? 180 : 0, { duration: Duracao.normal }));
  }, [isOpen, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Ionicons name="chevron-down" size={20} color={theme.iconColor} />
    </Animated.View>
  );
};

const CrossIcon = ({ isOpen }: { isOpen: boolean }) => {
  const { theme } = useAccordionContext();
  return (
    <Ionicons
      name={isOpen ? "remove" : "add"}
      size={20}
      color={theme.iconColor}
    />
  );
};

const Accordion = ({
  children,
  type = "single",
  theme = AccordionThemes.app,
  spacing = 0,
  value,
  defaultValue,
  onValueChange,
}: AccordionProps) => {
  const [interno, setInterno] = useState<readonly string[]>(defaultValue ?? []);
  const abertos = value ?? interno;
  const openItems = useMemo(() => new Set(abertos), [abertos]);

  const toggleItem = (id: string) => {
    const aberto = openItems.has(id);
    let proximo: string[];
    if (type === "single") proximo = aberto ? [] : [id];
    else proximo = aberto ? abertos.filter((v) => v !== id) : [...abertos, id];

    if (value === undefined) setInterno(proximo);
    onValueChange?.(proximo);
  };

  const childrenArray = Children.toArray(children);
  const childrenWithProps = childrenArray.map((child, index) => {
    if (isValidElement(child)) {
      return cloneElement(child as ReactElement<AccordionItemProps>, {
        isLast: index === childrenArray.length - 1,
      });
    }
    return child;
  });

  return (
    <AccordionContext.Provider
      value={{ openItems, toggleItem, theme, spacing }}
    >
      <View
        style={[
          styles.accordion,
          {
            backgroundColor: theme.backgroundColor,
            borderColor: theme.borderColor,
          },
        ]}
      >
        {childrenWithProps}
      </View>
    </AccordionContext.Provider>
  );
};

const AccordionItem = ({
  children,
  value,
  icon = "chevron",
  isLast = false,
}: AccordionItemProps): React.ReactNode => {
  const { openItems, theme, spacing } = useAccordionContext();
  const isOpen = openItems.has(value);

  return (
    <AccordionItemContext.Provider value={{ value, isOpen, icon }}>
      <Animated.View
        layout={transicaoLayout}
        entering={FadeIn.duration(Duracao.normal)}
        exiting={FadeOut.duration(Duracao.rapida)}
        style={[
          styles.item,
          {
            borderBottomColor: theme.borderColor,
            borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
            marginBottom: spacing,
          },
        ]}
      >
        {children}
      </Animated.View>
    </AccordionItemContext.Provider>
  );
};

const AccordionTrigger = ({
  children,
  accessibilityLabel,
  accessibilityHint,
}: AccordionTriggerProps) => {
  const { toggleItem, theme } = useAccordionContext();
  const { value, isOpen, icon } = useAccordionItemContext();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={
        accessibilityHint ?? (isOpen ? "Toque para recolher" : "Toque para expandir")
      }
      accessibilityState={{ expanded: isOpen }}
      onPress={() => toggleItem(value)}
      style={({ pressed }) => [
        styles.trigger,
        pressed && { backgroundColor: theme.pressedBackground },
      ]}
    >
      <View style={styles.triggerContent}>
        <View style={styles.triggerChildren}>{children}</View>
        {icon === "chevron" ? (
          <ChevronIcon isOpen={isOpen} />
        ) : (
          <CrossIcon isOpen={isOpen} />
        )}
      </View>
    </Pressable>
  );
};

const AccordionContent = ({ children }: AccordionContentProps) => {
  const { isOpen } = useAccordionItemContext();
  if (!isOpen) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(Duracao.normal)}
      exiting={FadeOut.duration(Duracao.rapida)}
      style={styles.content}
    >
      {children}
    </Animated.View>
  );
};

Accordion.Item = AccordionItem;
Accordion.Trigger = AccordionTrigger;
Accordion.Content = AccordionContent;

const styles = StyleSheet.create({
  accordion: {
    width: "100%",
    borderRadius: Raio.md,
    overflow: "hidden",
    borderWidth: 1,
  },
  item: {
    overflow: "hidden",
  },
  trigger: {
    minHeight: ALTURA_TOQUE,
    justifyContent: "center",
  },
  triggerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Espaco.sm,
    paddingVertical: Espaco.sm + Espaco.xs,
    paddingHorizontal: Espaco.md,
  },
  triggerChildren: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Espaco.md,
    paddingTop: Espaco.xs,
    paddingBottom: Espaco.md,
  },
});

export {
  AccordionThemes,
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
};
