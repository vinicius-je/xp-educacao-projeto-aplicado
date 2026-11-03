import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CartaoIndicador } from '@/components/dashboard/CartaoIndicador';
import { EsqueletoDashboard } from '@/components/dashboard/EsqueletoDashboard';
import { GraficoBarras, GraficoLinha } from '@/components/dashboard/Graficos';
import { ListaProdutos, ListaVariacaoPrecos } from '@/components/dashboard/Listas';
import { PainelGrafico } from '@/components/dashboard/PainelGrafico';
import { Tabs } from '@/components/ui/tabs';
import { Cores, Espaco, Fonte, Raio } from '@/constants/theme';
import { dataCurta, FILTROS, type FiltroPeriodo, mesCurto, mesPorExtenso } from '@/dashboard/periodo';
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
        <View style={styles.intro}>
          <Text style={styles.titulo} accessibilityRole="header">
            Gastos
          </Text>
          <Text style={styles.subtitulo}>
            {dados
              ? `De ${dataCurta(dados.periodo.inicio)} a ${dataCurta(dados.periodo.fim)}`
              : 'Resumo das notas salvas'}
          </Text>
        </View>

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

function Painel({ dados }: { dados: DadosDashboard }) {
  const { resumo, mensal, diaria, produtos, variacoes } = dados;
  const anterior = resumo.periodo_anterior;
  const bruto = resumo.total_gasto + resumo.total_descontos;
  const pctDesconto = bruto > 0 ? (resumo.total_descontos / bruto) * 100 : null;

  return (
    <View style={styles.secoes}>
      {resumo.qtd_notas === 0 ? (
        <SemNotas />
      ) : (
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
              resumo.projecao_mes != null
                ? `Previsão para o mês: ${formatarMoeda(resumo.projecao_mes)}`
                : undefined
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
            detalhe={
              pctDesconto !== null ? `${formatarNumeroBR(pctDesconto, 1, 1)}% do valor bruto` : undefined
            }
          />
        </View>
      )}

      <GraficoMensal mensal={mensal} />
      <GraficoAcumulado diaria={diaria} />

      <Cartao titulo="Produtos com mais gasto" descricao="No período escolhido">
        <ListaProdutos produtos={produtos} />
      </Cartao>
      <Cartao titulo="Preços que mudaram" descricao="Primeira e última compra no período">
        <ListaVariacaoPrecos variacoes={variacoes} />
      </Cartao>
    </View>
  );
}

function GraficoMensal({ mensal }: { mensal: DadosDashboard['mensal'] }) {
  if (mensal.length === 0) return null;
  const maior = mensal.reduce((a, b) => (b.total > a.total ? b : a));
  const atual = mensal[mensal.length - 1];
  const resumo =
    `Gasto por mês, de ${mesPorExtenso(mensal[0].mes)} a ${mesPorExtenso(atual.mes)}. ` +
    (maior.total > 0
      ? `Maior gasto em ${mesPorExtenso(maior.mes)}: ${formatarMoeda(maior.total)}. `
      : 'Sem gastos no período. ') +
    `${mesPorExtenso(atual.mes)}: ${formatarMoeda(atual.total)}.`;

  return (
    <PainelGrafico
      titulo="Gasto por mês"
      descricao={`Últimos ${mensal.length} meses · toque nas barras`}
      resumo={resumo}
      tabela={mensal.map((m) => ({ rotulo: mesPorExtenso(m.mes), valor: formatarMoeda(m.total) }))}>
      <GraficoBarras
        nomeSerie="Gasto"
        dados={mensal.map((m) => ({ rotulo: mesCurto(m.mes), valor: m.total }))}
      />
    </PainelGrafico>
  );
}

function GraficoAcumulado({ diaria }: { diaria: DadosDashboard['diaria'] }) {
  const { atual, anterior } = diaria;
  const ultimoDia = atual.dias[atual.dias.length - 1];
  if (!ultimoDia) return null;
  // Mesmo dia no mês anterior (ou o último dia dele, se for mais curto)
  const referencia = anterior.dias[Math.min(ultimoDia.dia, anterior.dias.length) - 1];
  const comparacao = referencia
    ? `${mesPorExtenso(anterior.mes)} até o dia ${referencia.dia}: ${formatarMoeda(referencia.acumulado)}`
    : undefined;

  return (
    <PainelGrafico
      titulo={`Acumulado em ${mesPorExtenso(atual.mes)}`}
      descricao={comparacao}
      resumo={
        `Gasto acumulado em ${mesPorExtenso(atual.mes)} até o dia ${ultimoDia.dia}: ` +
        `${formatarMoeda(ultimoDia.acumulado)}.` +
        (comparacao ? ` ${comparacao}.` : '')
      }
      tabela={atual.dias.map((d) => ({ rotulo: `Dia ${d.dia}`, valor: formatarMoeda(d.acumulado) }))}>
      <GraficoLinha
        dados={atual.dias.map((d) => ({ x: d.dia, y: d.acumulado }))}
        rotuloX={(dia) => `dia ${dia}`}
      />
    </PainelGrafico>
  );
}

function Cartao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <View style={styles.cartao}>
      <View style={styles.cabecalhoCartao}>
        <Text style={styles.tituloCartao} accessibilityRole="header">
          {titulo}
        </Text>
        {descricao ? <Text style={styles.descricaoCartao}>{descricao}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function SemNotas() {
  return (
    <View style={[styles.cartao, styles.semNotas]}>
      <Feather name="inbox" size={28} color={Cores.textoSecundario} />
      <Text style={styles.tituloCartao}>Nenhuma nota neste período</Text>
      <Text style={styles.textoSemNotas}>Envie a foto de um cupom para ver seus gastos aqui.</Text>
      <Botao titulo="Enviar nota" icone="camera" onPress={() => router.navigate('/')} />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Cores.fundo },
  conteudo: { paddingHorizontal: Espaco.tela, paddingVertical: Espaco.lg, gap: Espaco.lg },
  intro: { gap: Espaco.xs },
  titulo: { fontSize: Fonte.tituloTela, fontWeight: '700', color: Cores.texto },
  subtitulo: { fontSize: Fonte.normal, color: Cores.textoSecundario },
  bloco: { gap: Espaco.sm + Espaco.xs },
  secoes: { gap: Espaco.md },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: Espaco.md },
  cartaoInteiro: { flexBasis: '100%' },
  cartao: {
    gap: Espaco.sm,
    padding: Espaco.md,
    backgroundColor: Cores.superficie,
    borderRadius: Raio.md,
    borderWidth: 1,
    borderColor: Cores.borda,
  },
  cabecalhoCartao: { gap: 2 },
  tituloCartao: { fontSize: Fonte.normal, fontWeight: '600', color: Cores.texto },
  descricaoCartao: { fontSize: Fonte.pequena, color: Cores.textoSecundario },
  semNotas: { alignItems: 'center', gap: Espaco.sm + Espaco.xs, paddingVertical: Espaco.lg },
  textoSemNotas: { fontSize: Fonte.pequena + 1, color: Cores.textoSecundario, textAlign: 'center' },
});
