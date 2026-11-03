import { StyleSheet, Text, View } from 'react-native';

import type { ProdutoRanking, VariacaoPreco } from '@/api/dashboard';
import { descreverVariacao } from '@/components/dashboard/CartaoIndicador';
import { Cores, CoresGrafico, Espaco, Fonte, Raio } from '@/constants/theme';
import { dataCurta } from '@/dashboard/periodo';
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

/** Primeiro x último preço no período; alta em vermelho com seta, queda em verde com seta. */
export function ListaVariacaoPrecos({ variacoes }: { variacoes: VariacaoPreco[] }) {
  if (variacoes.length === 0) {
    return <SemItens texto="Ainda não há produto comprado mais de uma vez no período." />;
  }

  return (
    <View>
      {variacoes.map((v, indice) => {
        const selo = descreverVariacao(v.variacao_pct ?? null);
        const unidade = v.unidade ? ` (${v.unidade})` : '';
        const precos = `${formatarMoeda(v.preco_inicial)} → ${formatarMoeda(v.preco_atual)}`;
        return (
          <View
            key={`${v.produto_id}-${v.unidade ?? ''}`}
            accessible
            accessibilityLabel={`${v.nome}${unidade}: de ${formatarMoeda(v.preco_inicial)} em ${dataCurta(v.data_inicial)} para ${formatarMoeda(v.preco_atual)} em ${dataCurta(v.data_atual)}, ${selo.leitura}`}
            style={[styles.item, indice > 0 && styles.itemComDivisor]}>
            <View style={styles.linha}>
              <Text style={styles.nome} numberOfLines={2}>
                {v.nome}
                {unidade}
              </Text>
              <View style={[styles.selo, { backgroundColor: selo.fundo }]}>
                <Text style={[styles.textoSelo, { color: selo.cor }]}>{selo.texto}</Text>
              </View>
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
  vazio: { fontSize: Fonte.pequena, color: Cores.textoSecundario, paddingVertical: Espaco.sm },
  item: { gap: Espaco.xs + 2, paddingVertical: Espaco.sm + Espaco.xs },
  itemComDivisor: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Cores.borda },
  linha: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Espaco.md },
  nome: { flex: 1, fontSize: Fonte.pequena + 1, fontWeight: '600', color: Cores.texto },
  valor: { fontSize: Fonte.pequena + 1, fontWeight: '700', color: Cores.texto, fontVariant: ['tabular-nums'] },
  trilho: { height: 6, borderRadius: Raio.pilula, backgroundColor: CoresGrafico.grade, overflow: 'hidden' },
  barra: { height: '100%', borderRadius: Raio.pilula, backgroundColor: CoresGrafico.serie },
  detalhe: { fontSize: Fonte.pequena - 1, color: Cores.textoSecundario, fontVariant: ['tabular-nums'] },
  selo: { paddingHorizontal: Espaco.sm, paddingVertical: 2, borderRadius: Raio.pilula },
  textoSelo: { fontSize: Fonte.pequena - 1, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
