import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Botao } from '@/components/Botao';
import { Cartao } from '@/components/Cartao';
import { Cores, Espaco, Familia, Tipo } from '@/constants/theme';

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
    <Cartao
      titulo={titulo}
      descricao={descricao}
      acao={
        <Botao
          titulo={verTabela ? 'Gráfico' : 'Tabela'}
          icone={verTabela ? 'bar-chart-2' : 'list'}
          variante="texto"
          rotuloAcessivel={verTabela ? `Ver ${titulo} em gráfico` : `Ver ${titulo} em tabela`}
          onPress={() => setVerTabela((v) => !v)}
        />
      }>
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
    </Cartao>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', justifyContent: 'space-between', gap: Espaco.md, paddingVertical: Espaco.sm + Espaco.xs },
  linhaComDivisor: { borderTopWidth: 1, borderTopColor: Cores.borda },
  celula: { ...Tipo.rotulo, color: Cores.texto },
  valor: { ...Tipo.numeros, fontFamily: Familia.seminegrito },
});
