import { StyleSheet, View, type ViewStyle } from 'react-native';

import { Alert, type TAlertVariant } from '@/components/ui/alert';
import { Fonte, Raio } from '@/constants/theme';

export type TipoAviso = 'erro' | 'alerta' | 'sucesso' | 'info';

const VARIANTE: Record<TipoAviso, TAlertVariant> = {
  erro: 'destructive',
  alerta: 'warning',
  sucesso: 'success',
  info: 'default',
};

type Props = {
  mensagem: string;
  titulo?: string;
  tipo?: TipoAviso;
  estilo?: ViewStyle;
};

/** Mensagem de estado (Alert da Reacticx): ícone + texto, nunca só a cor. */
export function Aviso({ mensagem, titulo, tipo = 'erro', estilo }: Props) {
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityLabel={titulo ? `${titulo}. ${mensagem}` : mensagem}
      style={estilo}>
      <Alert theme="light" variant={VARIANTE[tipo]} style={styles.raiz}>
        <Alert.Icon />
        <Alert.Content>
          {titulo ? <Alert.Title style={styles.titulo}>{titulo}</Alert.Title> : null}
          <Alert.Description style={styles.descricao}>{mensagem}</Alert.Description>
        </Alert.Content>
      </Alert>
    </View>
  );
}

const styles = StyleSheet.create({
  // Sem sombra: o fundo colorido já separa o aviso do restante
  raiz: { borderRadius: Raio.md, shadowOpacity: 0, elevation: 0 },
  titulo: { fontSize: Fonte.pequena, fontWeight: '600' },
  descricao: { fontSize: Fonte.pequena, lineHeight: 20 },
});
