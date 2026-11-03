import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Botao } from '@/components/Botao';
import { Cores, Espaco, Fonte, Raio } from '@/constants/theme';

export type LinhaTabela = { rotulo: string; valor: string };

type Props = {
  titulo: string;
  descricao?: string;
  /** O que o gráfico mostra, em uma frase: lido pelo leitor de tela no lugar do desenho. */
  resumo: string;
  /** Os mesmos dados do gráfico, para quem prefere (ou precisa) ler em tabela. */
  tabela: LinhaTabela[];
  children: ReactNode;
};

/** Cartão de gráfico com título, resumo acessível e alternância gráfico/tabela. */
export function PainelGrafico({ titulo, descricao, resumo, tabela, children }: Props) {
  const [verTabela, setVerTabela] = useState(false);

  return (
    <View style={styles.cartao}>
      <View style={styles.cabecalho}>
        <View style={styles.titulos}>
          <Text style={styles.titulo} accessibilityRole="header">
            {titulo}
          </Text>
          {descricao ? <Text style={styles.descricao}>{descricao}</Text> : null}
        </View>
        <Botao
          titulo={verTabela ? 'Gráfico' : 'Tabela'}
          icone={verTabela ? 'bar-chart-2' : 'list'}
          variante="texto"
          rotuloAcessivel={verTabela ? `Ver ${titulo} em gráfico` : `Ver ${titulo} em tabela`}
          onPress={() => setVerTabela((v) => !v)}
        />
      </View>

      {verTabela ? (
        <View>
          {tabela.map((linha, indice) => (
            <View
              key={linha.rotulo}
              accessible
              accessibilityLabel={`${linha.rotulo}: ${linha.valor}`}
              style={[styles.linha, indice > 0 && styles.linhaComDivisor]}>
              <Text style={styles.celula}>{linha.rotulo}</Text>
              <Text style={[styles.celula, styles.valor]}>{linha.valor}</Text>
            </View>
          ))}
        </View>
      ) : (
        <View accessible accessibilityRole="image" accessibilityLabel={resumo}>
          {children}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    gap: Espaco.sm,
    padding: Espaco.md,
    backgroundColor: Cores.superficie,
    borderRadius: Raio.md,
    borderWidth: 1,
    borderColor: Cores.borda,
  },
  cabecalho: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Espaco.sm },
  titulos: { flex: 1, gap: 2, paddingTop: Espaco.sm },
  titulo: { fontSize: Fonte.normal, fontWeight: '600', color: Cores.texto },
  descricao: { fontSize: Fonte.pequena, color: Cores.textoSecundario },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Espaco.sm + 2 },
  linhaComDivisor: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Cores.borda },
  celula: { fontSize: Fonte.pequena + 1, color: Cores.texto },
  valor: { fontWeight: '600', fontVariant: ['tabular-nums'] },
});
