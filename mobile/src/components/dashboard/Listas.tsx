import { StyleSheet, Text, View } from 'react-native';

import type { ProdutoRanking, VariacaoPreco } from '@/api/dashboard';
import { SeloVariacao } from '@/components/dashboard/SeloVariacao';
import { Cores, CoresGrafico, Espaco, Familia, Raio, Tipo } from '@/constants/theme';
import { dataCurta } from '@/dashboard/periodo';
import { descreverVariacao } from '@/dashboard/variacao';
import { formatarMoeda } from '@/utils/numero';

function SemItens({ texto }: { texto: string }) {
  return <Text style={styles.vazio}>{texto}</Text>;
}

/** Ranking com barra horizontal proporcional ao maior gasto (nomes longos cabem melhor assim). */
export function ListaProdutos({ produtos }: { produtos: ProdutoRanking[] }) {
  if (produtos.length === 0) return <SemItens texto="Nenhum produto comprado no período." />;
  const maior = Math.max(...produtos.map((p) => p.total_gasto), 0.01);

  return (
    <View>
      {produtos.map((produto, indice) => {
        const compras = produto.compras === 1 ? '1 compra' : `${produto.compras} compras`;
        return (
          <View
            key={produto.produto_id}
            accessible
            accessibilityLabel={`${indice + 1}º, ${produto.nome}: ${formatarMoeda(produto.total_gasto)} em ${compras}`}
            style={[styles.item, indice > 0 && styles.itemComDivisor]}>
            <View style={styles.linha}>
              <Text style={styles.nome} numberOfLines={2}>
                {produto.nome}
              </Text>
              <Text style={styles.valor}>{formatarMoeda(produto.total_gasto)}</Text>
            </View>
            <View style={styles.trilho}>
              <View style={[styles.barra, { width: `${(produto.total_gasto / maior) * 100}%` }]} />
            </View>
            <Text style={styles.detalhe}>
              {compras} · última em {dataCurta(produto.ultima_compra)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Primeiro x último preço no período, com o selo de variação (seta e sinal, além da cor). */
export function ListaVariacaoPrecos({ variacoes }: { variacoes: VariacaoPreco[] }) {
  if (variacoes.length === 0) {
    return <SemItens texto="Ainda não há produto comprado mais de uma vez no período." />;
  }

  return (
    <View>
      {variacoes.map((v, indice) => {
        const variacao = descreverVariacao(v.variacao_pct ?? null);
        const unidade = v.unidade ? ` (${v.unidade})` : '';
        const precos = `${formatarMoeda(v.preco_inicial)} → ${formatarMoeda(v.preco_atual)}`;
        return (
          <View
            key={`${v.produto_id}-${v.unidade ?? ''}`}
            accessible
            accessibilityLabel={`${v.nome}${unidade}: de ${formatarMoeda(v.preco_inicial)} em ${dataCurta(v.data_inicial)} para ${formatarMoeda(v.preco_atual)} em ${dataCurta(v.data_atual)}, ${variacao.leitura}`}
            style={[styles.item, indice > 0 && styles.itemComDivisor]}>
            <View style={styles.linha}>
              <Text style={styles.nome} numberOfLines={2}>
                {v.nome}
                {unidade}
              </Text>
              <SeloVariacao variacao={variacao} />
            </View>
            <Text style={styles.detalhe}>
              {precos} · {dataCurta(v.data_inicial)} a {dataCurta(v.data_atual)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  vazio: { ...Tipo.rotulo, color: Cores.textoSecundario, paddingVertical: Espaco.sm },
  item: { gap: Espaco.sm, paddingVertical: Espaco.sm + Espaco.xs },
  itemComDivisor: { borderTopWidth: 1, borderTopColor: Cores.borda },
  linha: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Espaco.md },
  nome: { ...Tipo.corpo, flex: 1, fontFamily: Familia.seminegrito, color: Cores.texto },
  valor: { ...Tipo.corpo, ...Tipo.numeros, fontFamily: Familia.seminegrito, color: Cores.texto },
  trilho: { height: 8, borderRadius: Raio.pilula, backgroundColor: CoresGrafico.grade, overflow: 'hidden' },
  barra: { height: '100%', borderRadius: Raio.pilula, backgroundColor: CoresGrafico.serie },
  detalhe: { ...Tipo.auxiliar, ...Tipo.numeros, color: Cores.textoSecundario },
});
