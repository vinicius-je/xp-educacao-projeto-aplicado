import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Cores, Espaco, Fonte, Raio } from '@/constants/theme';
import { formatarNumeroBR } from '@/utils/numero';

type Props = {
  rotulo: string;
  valor: string;
  icone?: ComponentProps<typeof Feather>['name'];
  /** Linha de apoio abaixo do valor ("12,0% do valor bruto"). */
  detalhe?: string;
  /** Variação contra o período anterior; positivo = gastou mais. */
  variacao?: { pct: number | null; referencia: string };
  destaque?: boolean;
  estilo?: ViewStyle;
};

/** Indicador do dashboard: rótulo, valor e, opcionalmente, a variação com ícone e texto. */
export function CartaoIndicador({ rotulo, valor, icone, detalhe, variacao, destaque, estilo }: Props) {
  const textoVariacao = variacao ? descreverVariacao(variacao.pct) : null;
  const rotuloAcessivel = [
    `${rotulo}: ${valor}`,
    textoVariacao && variacao ? `${textoVariacao.leitura} ${variacao.referencia}` : null,
    detalhe,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <View accessible accessibilityLabel={rotuloAcessivel} style={[styles.cartao, estilo]}>
      <View style={styles.cabecalho}>
        {icone ? <Feather name={icone} size={16} color={Cores.textoSecundario} /> : null}
        <Text style={styles.rotulo}>{rotulo}</Text>
      </View>
      <Text style={[styles.valor, destaque && styles.valorDestaque]} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      {textoVariacao && variacao ? (
        <View style={styles.linhaVariacao}>
          <View style={[styles.selo, { backgroundColor: textoVariacao.fundo }]}>
            <Feather name={textoVariacao.icone} size={12} color={textoVariacao.cor} />
            <Text style={[styles.textoSelo, { color: textoVariacao.cor }]}>{textoVariacao.texto}</Text>
          </View>
          <Text style={styles.referencia}>{variacao.referencia}</Text>
        </View>
      ) : null}
      {detalhe ? <Text style={styles.detalhe}>{detalhe}</Text> : null}
    </View>
  );
}

type Variacao = {
  texto: string;
  leitura: string;
  icone: ComponentProps<typeof Feather>['name'];
  cor: string;
  fundo: string;
};

/** Gasto maior é ruim (vermelho, seta para cima); menor é bom (verde da paleta, seta para baixo). */
export function descreverVariacao(pct: number | null): Variacao {
  if (pct === null) {
    return { texto: 'Sem comparação', leitura: 'Sem gasto para comparar', icone: 'minus', cor: Cores.textoSecundario, fundo: Cores.divisor };
  }
  const valor = `${formatarNumeroBR(Math.abs(pct), 1, 1)}%`;
  if (pct > 0) {
    return { texto: `+${valor}`, leitura: `${valor} a mais`, icone: 'arrow-up-right', cor: Cores.perigo, fundo: Cores.fundoPerigo };
  }
  if (pct < 0) {
    return { texto: `−${valor}`, leitura: `${valor} a menos`, icone: 'arrow-down-right', cor: Cores.texto, fundo: Cores.destaquePositivo };
  }
  return { texto: 'Igual', leitura: 'Igual', icone: 'minus', cor: Cores.textoSecundario, fundo: Cores.divisor };
}

const styles = StyleSheet.create({
  cartao: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: Espaco.xs + 2,
    padding: Espaco.md,
    backgroundColor: Cores.superficie,
    borderRadius: Raio.md,
    borderWidth: 1,
    borderColor: Cores.borda,
  },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: Espaco.xs + 2 },
  rotulo: { fontSize: Fonte.pequena, color: Cores.textoSecundario, fontWeight: '500' },
  valor: { fontSize: Fonte.media + 2, fontWeight: '700', color: Cores.texto, fontVariant: ['tabular-nums'] },
  valorDestaque: { fontSize: Fonte.tituloTela + 4 },
  linhaVariacao: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Espaco.sm },
  selo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espaco.xs,
    paddingHorizontal: Espaco.sm,
    paddingVertical: 2,
    borderRadius: Raio.pilula,
  },
  textoSelo: { fontSize: Fonte.pequena - 1, fontWeight: '700', fontVariant: ['tabular-nums'] },
  referencia: { fontSize: Fonte.pequena - 1, color: Cores.textoSecundario },
  detalhe: { fontSize: Fonte.pequena - 1, color: Cores.textoSecundario },
});
