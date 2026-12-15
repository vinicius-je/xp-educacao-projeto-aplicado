import { Feather } from '@expo/vector-icons';
import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ALTURA_TOQUE, Cores, Espaco, Raio, Tipo } from '@/constants/theme';

type Props = {
  /** Texto do botão com a seção fechada; aberto, vira "Ocultar …". */
  titulo?: string;
  tituloAberto?: string;
  /** O que tem dentro, para a pessoa saber antes de abrir. */
  descricao?: string;
  children: ReactNode;
};

/**
 * Conteúdo secundário escondido atrás de um botão, para a tela abrir enxuta.
 * Fechada, nada do conteúdo é montado.
 */
export function SecaoRecolhivel({
  titulo = 'Ver detalhes',
  tituloAberto = 'Ocultar detalhes',
  descricao,
  children,
}: Props) {
  const [aberta, setAberta] = useState(false);
  const rotulo = aberta ? tituloAberto : titulo;

  return (
    <View style={styles.secao}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={rotulo}
        accessibilityHint={descricao}
        accessibilityState={{ expanded: aberta }}
        onPress={() => setAberta((a) => !a)}
        style={({ pressed }) => [styles.botao, pressed && styles.pressionado]}>
        <View style={styles.textos}>
          <Text style={styles.titulo}>{rotulo}</Text>
          {descricao ? <Text style={styles.descricao}>{descricao}</Text> : null}
        </View>
        <Feather name={aberta ? 'chevron-up' : 'chevron-down'} size={20} color={Cores.primaria} />
      </Pressable>
      {aberta ? <View style={styles.conteudo}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  secao: { gap: Espaco.md },
  botao: {
    minHeight: ALTURA_TOQUE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espaco.md,
    paddingHorizontal: Espaco.md,
    paddingVertical: Espaco.sm + Espaco.xs,
    backgroundColor: Cores.superficie,
    borderRadius: Raio.md,
    borderWidth: 1,
    borderColor: Cores.borda,
  },
  pressionado: { backgroundColor: Cores.fundoPrimaria },
  textos: { flex: 1, gap: 2 },
  titulo: { ...Tipo.botao, color: Cores.primaria },
  descricao: { ...Tipo.auxiliar, color: Cores.textoSecundario },
  conteudo: { gap: Espaco.md },
});
