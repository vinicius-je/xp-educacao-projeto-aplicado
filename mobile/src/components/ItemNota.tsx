import type { ComponentProps } from 'react';
import { type Control, useWatch } from 'react-hook-form';
import { StyleSheet, Text, View } from 'react-native';

import type { Feather } from '@expo/vector-icons';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CampoNota } from '@/components/CampoNota';
import { Etiqueta, type TipoEtiqueta } from '@/components/Etiqueta';
import { Accordion } from '@/components/ui/accordion';
import { Cores, Espaco, Fonte } from '@/constants/theme';
import {
  divergenciaDoItem,
  type NotaFormulario,
  type SituacaoItem,
  situacaoDoItem,
  valorDoItem,
} from '@/nota/formulario';
import { arredondarCentavos, formatarMoeda, formatarNumeroBR, parseNumeroBR } from '@/utils/numero';

type Selo = { texto: string; tipo: TipoEtiqueta; icone: ComponentProps<typeof Feather>['name'] };

const SELO: Record<SituacaoItem, Selo | null> = {
  erro: { texto: 'Corrigir', tipo: 'erro', icone: 'alert-circle' },
  ausente: { texto: 'Conferir', tipo: 'alerta', icone: 'help-circle' },
  divergente: { texto: 'Conferir valores', tipo: 'alerta', icone: 'alert-triangle' },
  novo: { texto: 'Adicionado', tipo: 'info', icone: 'plus' },
  editado: { texto: 'Editado', tipo: 'info', icone: 'edit-2' },
  ok: null,
};

type Props = {
  indice: number;
  /** Chave do item no accordion (id do useFieldArray). */
  value: string;
  control: Control<NotaFormulario>;
  temErro: boolean;
  onRemover: () => void;
  /** Repassado pelo Accordion para o último item não ter divisor. */
  isLast?: boolean;
};

/**
 * Item da nota como linha de resumo (produto, quantidade × preço, total).
 * Tocar abre os campos para edição ali mesmo.
 */
export function ItemNota({ indice, value, control, temErro, onRemover, isLast }: Props) {
  const item = useWatch({ control, name: `itens.${indice}` });
  // Durante a remoção, o índice pode deixar de existir antes de o componente sair
  if (!item) return null;

  const numero = indice + 1;
  const original = item.extraido ?? undefined;
  const selo = SELO[situacaoDoItem(item, temErro)];
  const valor = valorDoItem(item);
  const divergencia = divergenciaDoItem(item);

  const produto = item.produto.trim();
  const quantidade = parseNumeroBR(item.quantidade);
  const preco = parseNumeroBR(item.preco_unitario);
  const unidade = item.unidade.trim().toUpperCase();
  const resumo =
    quantidade !== null && preco !== null
      ? `${formatarNumeroBR(quantidade, 0, 3)}${unidade ? ` ${unidade}` : ''} × R$ ${formatarNumeroBR(preco, 2, 3)}`
      : 'Quantidade ou preço a preencher';
  const total = valor !== null ? formatarMoeda(valor) : '—';

  const rotulo = [
    `Item ${numero}: ${produto || 'sem nome'}`,
    resumo,
    `Total ${valor !== null ? formatarMoeda(valor) : 'não informado'}`,
    selo?.texto,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Accordion.Item value={value} isLast={isLast}>
      <Accordion.Trigger accessibilityLabel={rotulo}>
        <View style={styles.resumo}>
          <View style={styles.linhaResumo}>
            <Text style={[styles.produto, !produto && styles.semNome]} numberOfLines={2}>
              {produto || 'Produto sem nome'}
            </Text>
            <Text style={styles.total}>{total}</Text>
          </View>
          <Text style={styles.detalhe}>{resumo}</Text>
          {selo ? <Etiqueta {...selo} /> : null}
        </View>
      </Accordion.Trigger>

      <Accordion.Content>
        <View style={styles.campos}>
          <CampoNota
            control={control}
            name={`itens.${indice}.produto`}
            rotulo="Produto"
            accessibilityLabel={`Produto do item ${numero}`}
            original={original?.produto}
            sinalizarAusente
            autoCapitalize="characters"
          />

          <View style={styles.linha}>
            <CampoNota
              control={control}
              name={`itens.${indice}.quantidade`}
              rotulo="Quantidade"
              accessibilityLabel={`Quantidade do item ${numero}`}
              original={original?.quantidade}
              sinalizarAusente
              keyboardType="decimal-pad"
              estilo={styles.coluna}
            />
            <CampoNota
              control={control}
              name={`itens.${indice}.unidade`}
              rotulo="Unidade"
              accessibilityLabel={`Unidade do item ${numero}`}
              original={original?.unidade}
              transformar={(texto) => texto.toUpperCase()}
              autoCapitalize="characters"
              maxLength={5}
              placeholder="UN"
              estilo={styles.colunaEstreita}
            />
          </View>

          <View style={styles.linha}>
            <CampoNota
              control={control}
              name={`itens.${indice}.preco_unitario`}
              rotulo="Preço unitário (R$)"
              accessibilityLabel={`Preço unitário do item ${numero}`}
              original={original?.preco_unitario}
              sinalizarAusente
              keyboardType="decimal-pad"
              estilo={styles.coluna}
            />
            <CampoNota
              control={control}
              name={`itens.${indice}.valor_total`}
              rotulo="Valor total (R$)"
              accessibilityLabel={`Valor total do item ${numero}`}
              original={original?.valor_total}
              keyboardType="decimal-pad"
              estilo={styles.coluna}
            />
          </View>

          {divergencia !== null && quantidade !== null && preco !== null ? (
            <Aviso
              tipo="alerta"
              mensagem={`Quantidade × preço unitário dá ${formatarMoeda(arredondarCentavos(quantidade * preco))}, mas o valor total está ${total}. Confira os números com a foto.`}
            />
          ) : null}

          <Botao
            titulo="Remover item"
            icone="trash-2"
            variante="perigo"
            rotuloAcessivel={`Remover item ${numero}`}
            onPress={onRemover}
          />
        </View>
      </Accordion.Content>
    </Accordion.Item>
  );
}

const styles = StyleSheet.create({
  resumo: { gap: Espaco.xs },
  linhaResumo: { flexDirection: 'row', alignItems: 'flex-start', gap: Espaco.md },
  produto: { flex: 1, fontSize: Fonte.normal, fontWeight: '600', color: Cores.texto },
  semNome: { color: Cores.alerta, fontStyle: 'italic' },
  total: { fontSize: Fonte.normal, fontWeight: '600', color: Cores.texto, fontVariant: ['tabular-nums'] },
  detalhe: { fontSize: Fonte.pequena, color: Cores.textoSecundario, fontVariant: ['tabular-nums'] },
  campos: { gap: Espaco.md },
  linha: { flexDirection: 'row', gap: Espaco.md },
  coluna: { flex: 1 },
  colunaEstreita: { flex: 0.7 },
});
