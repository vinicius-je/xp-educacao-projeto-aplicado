import { zodResolver } from '@hookform/resolvers/zod';
import { Feather } from '@expo/vector-icons';
import { Redirect, router, Stack, usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { confirmarNota, type NotaResponse } from '@/api/notas';
import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CampoNota } from '@/components/CampoNota';
import { FotoOriginal } from '@/components/FotoOriginal';
import { ItemNota } from '@/components/ItemNota';
import { notificar, notificarSucesso } from '@/components/notificar';
import { Secao } from '@/components/Secao';
import { Accordion } from '@/components/ui/accordion';
import { VisualizadorFoto } from '@/components/VisualizadorFoto';
import { ALTURA_TOQUE, Cores, Espaco, Fonte } from '@/constants/theme';
import {
  CAMPOS_ITEM_CONFERIR,
  contarErros,
  divergenciaDoTotal,
  ITEM_VAZIO,
  itemPrecisaConferir,
  mascaraData,
  type NotaFormulario,
  notaSchema,
  origemDoCampo,
  paraFormulario,
  paraPayload,
  somaItens,
} from '@/nota/formulario';
import { useNotaStore } from '@/nota/store';
import { formatarMoeda } from '@/utils/numero';

export default function RevisaoScreen() {
  const nota = useNotaStore((s) => s.nota);
  if (!nota) return <Redirect href="/" />;
  return <FormularioNota nota={nota} />;
}

/** Campos do topo que a foto deveria trazer. */
const CAMPOS_TOPO_CONFERIR = ['empresa', 'data', 'valor_total'] as const;

/** Quantos campos importantes vieram vazios da foto e ainda não foram preenchidos. */
function contarAusentes(form: NotaFormulario, original: NotaFormulario): number {
  const topo = CAMPOS_TOPO_CONFERIR.filter(
    (campo) => origemDoCampo(form[campo], original[campo], true) === 'ausente',
  ).length;
  const itens = form.itens.reduce((total, item) => {
    const extraido = item.extraido;
    if (!extraido) return total;
    return (
      total +
      CAMPOS_ITEM_CONFERIR.filter((campo) => origemDoCampo(item[campo], extraido[campo], true) === 'ausente')
        .length
    );
  }, 0);
  return topo + itens;
}

function FormularioNota({ nota }: { nota: NotaResponse }) {
  const imagem = useNotaStore((s) => s.imagem);
  const limparImagem = useNotaStore((s) => s.limparImagem);
  const [original] = useState(() => paraFormulario(nota));
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [fotoAberta, setFotoAberta] = useState(false);

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting, isSubmitted },
  } = useForm<NotaFormulario>({
    resolver: zodResolver(notaSchema),
    defaultValues: original,
    mode: 'onBlur',
  });
  const { fields, append, insert, remove } = useFieldArray({ control, name: 'itens' });

  // Itens com algo a conferir já começam abertos; os demais ficam como resumo
  const [abertos, setAbertos] = useState<string[]>(() =>
    fields.filter((_, i) => itemPrecisaConferir(original.itens[i])).map((f) => f.id),
  );
  // O id do item adicionado só existe no render seguinte ao append
  const [abrirAPartirDe, setAbrirAPartirDe] = useState<number | null>(null);
  if (abrirAPartirDe !== null && fields.length > abrirAPartirDe) {
    const novos = fields.slice(abrirAPartirDe).map((f) => f.id);
    setAbrirAPartirDe(null);
    setAbertos((atuais) => [...atuais, ...novos]);
  }

  const form = useWatch({ control }) as NotaFormulario;
  const soma = somaItens(form.itens);
  const divergencia = divergenciaDoTotal(form.itens, form.valor_total, form.desconto);
  const ausentes = contarAusentes(form, original);
  const totalErros = contarErros(errors);
  const nadaReconhecido =
    original.itens.length === 0 && CAMPOS_TOPO_CONFERIR.every((campo) => !original[campo]);

  // Os dados extraídos só existem em memória: confirmar antes de descartar
  const desativarConfirmacao = usePreventRemove(!salvo, ({ repeat }) => {
    Alert.alert('Descartar nota?', 'Os dados extraídos ainda não foram salvos.', [
      { text: 'Continuar editando', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          setSalvo(true);
          repeat();
        },
      },
    ]);
  });

  function adicionarItem() {
    setAbrirAPartirDe(fields.length);
    append({ ...ITEM_VAZIO });
  }

  function removerItem(indice: number) {
    const item = getValues(`itens.${indice}`);
    remove(indice);
    notificar('Item removido', {
      descricao: item.produto.trim() || undefined,
      acao: {
        rotulo: 'Desfazer',
        aoTocar: () => insert(Math.min(indice, getValues('itens').length), item),
      },
    });
  }

  const salvar = handleSubmit(
    async (dados) => {
      setErroEnvio(null);
      try {
        const criada = await confirmarNota(paraPayload(dados, nota.imagem_id));
        setSalvo(true);
        desativarConfirmacao();
        notificarSucesso('Nota salva', `Compra de ${formatarMoeda(criada.valor_total)} registrada.`);
        limparImagem();
        router.dismissTo('/');
      } catch (e) {
        setErroEnvio(e instanceof ApiError ? e.message : 'Erro inesperado ao salvar a nota.');
      }
    },
    (erros) => {
      // Abre os itens com erro para a mensagem aparecer junto do campo
      const comErro = fields.filter((_, i) => erros.itens?.[i]).map((f) => f.id);
      setAbertos((atuais) => [...new Set([...atuais, ...comErro])]);
    },
  );

  const erroItens = errors.itens?.root?.message ?? errors.itens?.message;

  return (
    <SafeAreaView style={styles.tela} edges={['bottom']}>
      {imagem ? (
        <Stack.Screen
          options={{
            headerRight: () => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver foto original"
                onPress={() => setFotoAberta(true)}
                hitSlop={8}
                style={styles.botaoCabecalho}>
                <Feather name="image" size={18} color={Cores.primaria} />
                <Text style={styles.textoBotaoCabecalho}>Ver foto</Text>
              </Pressable>
            ),
          }}
        />
      ) : null}

      <KeyboardAvoidingView style={styles.tela} behavior="padding" keyboardVerticalOffset={96}>
        <ScrollView
          contentContainerStyle={styles.conteudo}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          <View style={styles.intro}>
            <Text style={styles.titulo} accessibilityRole="header">
              Revise os dados
            </Text>
            <Text style={styles.subtitulo}>
              Preenchemos os campos com o que lemos na foto. Compare e corrija o que estiver diferente.
            </Text>
          </View>

          {imagem ? <FotoOriginal uri={imagem.uri} onAmpliar={() => setFotoAberta(true)} /> : null}

          {nadaReconhecido ? (
            <View style={styles.bloco}>
              <Aviso
                tipo="alerta"
                titulo="Não reconhecemos os dados desta foto"
                mensagem="Preencha os campos abaixo ou volte e tente uma foto mais nítida."
              />
              <Botao titulo="Escolher outra foto" variante="secundaria" icone="camera" onPress={() => router.back()} />
            </View>
          ) : ausentes > 0 ? (
            <Aviso
              tipo="alerta"
              titulo={ausentes === 1 ? '1 campo para conferir' : `${ausentes} campos para conferir`}
              mensagem="Não encontramos esses dados na foto. Eles estão marcados com “Não encontrado” ou “Conferir”."
            />
          ) : null}

          <Secao titulo="Compra" cartao>
            <CampoNota
              control={control}
              name="empresa"
              rotulo="Estabelecimento"
              original={original.empresa}
              sinalizarAusente
              autoCapitalize="characters"
            />
            <CampoNota
              control={control}
              name="data"
              rotulo="Data da compra"
              original={original.data}
              sinalizarAusente
              transformar={mascaraData}
              keyboardType="number-pad"
              placeholder="DD/MM/AAAA"
              maxLength={10}
            />
          </Secao>

          <Secao
            titulo={`Itens (${fields.length})`}
            descricao={fields.length > 0 ? 'Toque em um item para ver e editar os detalhes.' : undefined}>
            {fields.length > 0 ? (
              <Accordion type="multiple" value={abertos} onValueChange={setAbertos}>
                {fields.map((field, indice) => (
                  <ItemNota
                    key={field.id}
                    value={field.id}
                    indice={indice}
                    control={control}
                    temErro={Boolean(errors.itens?.[indice])}
                    onRemover={() => removerItem(indice)}
                  />
                ))}
              </Accordion>
            ) : (
              <Aviso tipo="info" mensagem="Nenhum item reconhecido. Adicione os produtos da nota." />
            )}
            {erroItens ? <Aviso mensagem={erroItens} /> : null}
            <Botao titulo="Adicionar item" icone="plus" variante="secundaria" onPress={adicionarItem} />
          </Secao>

          <Secao titulo="Valores" cartao>
            <View style={styles.soma}>
              <Text style={styles.rotuloSoma}>Soma dos itens</Text>
              <Text style={styles.valorSoma}>{formatarMoeda(soma)}</Text>
            </View>
            <View style={styles.linha}>
              <CampoNota
                control={control}
                name="desconto"
                rotulo="Desconto (R$)"
                original={original.desconto}
                keyboardType="decimal-pad"
                placeholder="0,00"
                estilo={styles.coluna}
              />
              <CampoNota
                control={control}
                name="valor_total"
                rotulo="Valor pago (R$)"
                original={original.valor_total}
                sinalizarAusente
                keyboardType="decimal-pad"
                estilo={styles.coluna}
              />
            </View>
            {divergencia !== null ? (
              <Aviso
                tipo="alerta"
                mensagem={`O valor pago difere da soma dos itens menos o desconto em ${formatarMoeda(Math.abs(divergencia))}. Confira os valores.`}
              />
            ) : null}
          </Secao>
        </ScrollView>

        <View style={styles.rodape}>
          {isSubmitted && totalErros > 0 ? (
            <Aviso
              titulo="Não foi possível salvar"
              mensagem={
                totalErros === 1
                  ? 'Corrija o campo marcado com erro.'
                  : `Corrija os ${totalErros} campos marcados com erro.`
              }
            />
          ) : null}
          {erroEnvio ? <Aviso titulo="Não foi possível salvar" mensagem={erroEnvio} /> : null}
          <Botao titulo="Confirmar e salvar" icone="check" onPress={salvar} carregando={isSubmitting} />
        </View>
      </KeyboardAvoidingView>

      {imagem ? (
        <VisualizadorFoto uri={imagem.uri} visivel={fotoAberta} onFechar={() => setFotoAberta(false)} />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Cores.fundo },
  conteudo: {
    paddingHorizontal: Espaco.tela,
    paddingTop: Espaco.sm,
    paddingBottom: Espaco.xl,
    gap: Espaco.lg,
  },
  intro: { gap: Espaco.sm },
  titulo: { fontSize: Fonte.tituloTela, fontWeight: '700', color: Cores.texto },
  subtitulo: { fontSize: Fonte.normal, lineHeight: 22, color: Cores.textoSecundario },
  bloco: { gap: Espaco.sm + Espaco.xs },
  soma: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  rotuloSoma: { fontSize: Fonte.normal, color: Cores.textoSecundario },
  valorSoma: { fontSize: Fonte.media, fontWeight: '600', color: Cores.texto, fontVariant: ['tabular-nums'] },
  linha: { flexDirection: 'row', gap: Espaco.md },
  coluna: { flex: 1 },
  rodape: {
    paddingHorizontal: Espaco.tela,
    paddingVertical: Espaco.md,
    gap: Espaco.sm + Espaco.xs,
    backgroundColor: Cores.superficie,
    borderTopWidth: 1,
    borderTopColor: Cores.borda,
  },
  botaoCabecalho: {
    minHeight: ALTURA_TOQUE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espaco.xs + 2,
    paddingHorizontal: Espaco.xs,
  },
  textoBotaoCabecalho: { fontSize: Fonte.normal, fontWeight: '600', color: Cores.primaria },
});
