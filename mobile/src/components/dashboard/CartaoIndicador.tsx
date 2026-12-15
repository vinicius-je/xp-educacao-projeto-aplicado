import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Cartao } from '@/components/Cartao';
import { SeloVariacao } from '@/components/dashboard/SeloVariacao';
import { Cores, Espaco, Familia, Tipo } from '@/constants/theme';
import { descreverVariacao } from '@/dashboard/variacao';

type Props = {
  rotulo: string;
  valor: string;
  icone?: ComponentProps<typeof Feather>['name'];
  /** Linha de apoio abaixo do valor ("12,0% do valor bruto"). */
  detalhe?: string;
  /** Variação contra o período anterior; positivo = gastou mais. */
  variacao?: { pct: number | null; referencia: string };
  /** O indicador principal da tela: valor maior e cartão em destaque. */
  destaque?: boolean;
  estilo?: StyleProp<ViewStyle>;
};

/** Indicador do dashboard: rótulo, valor e, opcionalmente, a variação com ícone e texto. */
export function CartaoIndicador({ rotulo, valor, icone, detalhe, variacao, destaque, estilo }: Props) {
  const descricaoVariacao = variacao ? descreverVariacao(variacao.pct) : null;
  const rotuloAcessivel = [
    `${rotulo}: ${valor}`,
    descricaoVariacao && variacao ? `${descricaoVariacao.leitura} ${variacao.referencia}` : null,
    detalhe,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Cartao destaque={destaque} rotuloAcessivel={rotuloAcessivel} estilo={[styles.cartao, estilo]}>
      <View style={styles.cabecalho}>
        {icone ? (
          <Feather name={icone} size={16} color={destaque ? Cores.primaria : Cores.textoSecundario} />
        ) : null}
        <Text style={styles.rotulo}>{rotulo}</Text>
      </View>
      <Text style={destaque ? styles.valorDestaque : styles.valor} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      {descricaoVariacao && variacao ? (
        <View style={styles.linhaVariacao}>
          <SeloVariacao variacao={descricaoVariacao} />
          <Text style={styles.auxiliar}>{variacao.referencia}</Text>
        </View>
      ) : null}
      {detalhe ? <Text style={styles.auxiliar}>{detalhe}</Text> : null}
    </Cartao>
  );
}

const styles = StyleSheet.create({
  cartao: { flexGrow: 1, flexBasis: '45%' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: Espaco.sm },
  rotulo: { ...Tipo.rotulo, fontFamily: Familia.media, color: Cores.textoSecundario },
  valor: { ...Tipo.valor, color: Cores.texto },
  valorDestaque: { ...Tipo.valorDestaque, color: Cores.texto },
  linhaVariacao: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Espaco.sm },
  auxiliar: { ...Tipo.auxiliar, color: Cores.textoSecundario },
});
