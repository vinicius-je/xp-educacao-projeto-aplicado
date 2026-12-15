import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CabecalhoTela } from '@/components/CabecalhoTela';
import { Cartao } from '@/components/Cartao';
import { CartaoIndicador } from '@/components/dashboard/CartaoIndicador';
import { EsqueletoDashboard } from '@/components/dashboard/EsqueletoDashboard';
import { GraficoAcumulado, GraficoMensal } from '@/components/dashboard/GraficosGastos';
import { ListaProdutos, ListaVariacaoPrecos } from '@/components/dashboard/Listas';
import { EstadoVazio } from '@/components/EstadoVazio';
import { SecaoRecolhivel } from '@/components/SecaoRecolhivel';
import { Tabs } from '@/components/ui/tabs';
import { Cores, Espaco } from '@/constants/theme';
import { dataCurta, FILTROS, type FiltroPeriodo } from '@/dashboard/periodo';
import { type DadosDashboard, useDashboard } from '@/dashboard/useDashboard';
import { formatarMoeda, formatarNumeroBR } from '@/utils/numero';

export default function GastosScreen() {
  const [filtro, setFiltro] = useState<FiltroPeriodo>('mes');
  const { estado, atualizar } = useDashboard(filtro);
  const { dados } = estado;
  const atualizando = estado.status === 'carregando' && dados !== null;

  return (
    <SafeAreaView style={styles.tela} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.conteudo}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={atualizar}
            tintColor={Cores.primaria}
            colors={[Cores.primaria]}
          />
        }>
        <CabecalhoTela
          titulo="Gastos"
          subtitulo={
            dados
              ? `De ${dataCurta(dados.periodo.inicio)} a ${dataCurta(dados.periodo.fim)}`
              : 'Resumo das notas salvas'
          }
        />

        <Tabs value={filtro} onValueChange={(valor) => setFiltro(valor as FiltroPeriodo)} theme="light">
          <Tabs.List size="lg">
            {FILTROS.map((f) => (
              <Tabs.Trigger key={f.valor} value={f.valor}>
                {f.rotulo}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        </Tabs>

        {estado.status === 'erro' ? (
          <View style={styles.bloco}>
            <Aviso titulo="Não foi possível carregar os gastos" mensagem={estado.erro} />
            <Botao titulo="Tentar novamente" icone="refresh-cw" variante="secundaria" onPress={atualizar} />
          </View>
        ) : null}

        {dados ? (
          <Painel dados={dados} />
        ) : estado.status === 'carregando' ? (
          <EsqueletoDashboard />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Topo enxuto (o total e os indicadores, mais o gráfico mensal); o resto fica em
 * "Ver detalhes" para quem quer ir além.
 */
function Painel({ dados }: { dados: DadosDashboard }) {
  const { resumo, mensal, diaria, produtos, variacoes } = dados;

  return (
    <View style={styles.secoes}>
      {resumo.qtd_notas === 0 ? (
        <EstadoVazio
          icone="inbox"
          titulo="Nenhuma nota neste período"
          mensagem="Envie a foto de um cupom para ver seus gastos aqui."
          acao={<Botao titulo="Enviar nota" icone="camera" onPress={() => router.navigate('/')} />}
        />
      ) : (
        <Indicadores resumo={resumo} />
      )}

      <GraficoMensal mensal={mensal} />

      <SecaoRecolhivel descricao="Acumulado do mês, produtos com mais gasto e preços que mudaram">
        <GraficoAcumulado diaria={diaria} />
        <Cartao titulo="Produtos com mais gasto" descricao="No período escolhido">
          <ListaProdutos produtos={produtos} />
        </Cartao>
        <Cartao titulo="Preços que mudaram" descricao="Primeira e última compra no período">
          <ListaVariacaoPrecos variacoes={variacoes} />
        </Cartao>
      </SecaoRecolhivel>
    </View>
  );
}

function Indicadores({ resumo }: { resumo: DadosDashboard['resumo'] }) {
  const anterior = resumo.periodo_anterior;
  const bruto = resumo.total_gasto + resumo.total_descontos;
  const pctDesconto = bruto > 0 ? (resumo.total_descontos / bruto) * 100 : null;

  return (
    <View style={styles.grade} accessibilityRole="summary">
      <CartaoIndicador
        rotulo="Total gasto"
        icone="shopping-bag"
        valor={formatarMoeda(resumo.total_gasto)}
        variacao={{
          pct: resumo.variacao_total_pct ?? null,
          referencia: `vs ${dataCurta(anterior.inicio)} a ${dataCurta(anterior.fim)}`,
        }}
        detalhe={
          resumo.projecao_mes != null ? `Previsão para o mês: ${formatarMoeda(resumo.projecao_mes)}` : undefined
        }
        destaque
        estilo={styles.cartaoInteiro}
      />
      <CartaoIndicador rotulo="Notas" icone="file-text" valor={String(resumo.qtd_notas)} />
      <CartaoIndicador rotulo="Ticket médio" icone="tag" valor={formatarMoeda(resumo.ticket_medio)} />
      <CartaoIndicador
        rotulo="Descontos"
        icone="percent"
        valor={formatarMoeda(resumo.total_descontos)}
        detalhe={pctDesconto !== null ? `${formatarNumeroBR(pctDesconto, 1, 1)}% do valor bruto` : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Cores.fundo },
  conteudo: { paddingHorizontal: Espaco.tela, paddingVertical: Espaco.lg, gap: Espaco.lg },
  bloco: { gap: Espaco.sm + Espaco.xs },
  secoes: { gap: Espaco.md },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: Espaco.md },
  cartaoInteiro: { flexBasis: '100%' },
});
