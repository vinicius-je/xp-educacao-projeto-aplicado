import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, router, usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { confirmarNota, type NotaResponse } from '@/api/notas';
import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CampoTexto } from '@/components/CampoTexto';
import { ItemCard } from '@/components/ItemCard';
import { Cores, Espaco, Fonte, Raio } from '@/constants/theme';
import {
  divergenciaDoTotal,
  ITEM_VAZIO,
  mascaraData,
  type NotaFormulario,
  notaSchema,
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

function FormularioNota({ nota }: { nota: NotaResponse }) {
  const limparImagem = useNotaStore((s) => s.limparImagem);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NotaFormulario>({
    resolver: zodResolver(notaSchema),
    defaultValues: paraFormulario(nota),
    mode: 'onBlur',
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'itens' });

  const itens = useWatch({ control, name: 'itens' });
  const valorPago = useWatch({ control, name: 'valor_total' });
  const desconto = useWatch({ control, name: 'desconto' });
  const soma = somaItens(itens);
  const divergencia = divergenciaDoTotal(itens, valorPago, desconto);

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

  const salvar = handleSubmit(async (form) => {
    setErroEnvio(null);
    try {
      const criada = await confirmarNota(paraPayload(form, nota.imagem_id));
      setSalvo(true);
      desativarConfirmacao();
      Alert.alert('Nota salva', `Compra de ${formatarMoeda(criada.valor_total)} registrada.`);
      limparImagem();
      router.dismissTo('/');
    } catch (e) {
      setErroEnvio(e instanceof ApiError ? e.message : 'Erro inesperado ao salvar a nota.');
    }
  });

  const erroItens = errors.itens?.root?.message ?? errors.itens?.message;

  return (
    <SafeAreaView style={styles.tela} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.tela} behavior="padding" keyboardVerticalOffset={96}>
        <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
          <Text style={styles.secao}>Dados da compra</Text>
          <View style={styles.card}>
            <Controller
              control={control}
              name="empresa"
              render={({ field }) => (
                <CampoTexto
                  rotulo="Estabelecimento"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  erro={errors.empresa?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="data"
              render={({ field }) => (
                <CampoTexto
                  rotulo="Data da compra"
                  value={field.value}
                  onChangeText={(texto) => field.onChange(mascaraData(texto))}
                  onBlur={field.onBlur}
                  keyboardType="number-pad"
                  placeholder="DD/MM/AAAA"
                  maxLength={10}
                  erro={errors.data?.message}
                />
              )}
            />
          </View>

          <Text style={styles.secao}>Itens ({fields.length})</Text>
          {fields.map((field, indice) => (
            <ItemCard
              key={field.id}
              indice={indice}
              control={control}
              erros={errors.itens}
              onRemover={() => remove(indice)}
            />
          ))}
          {erroItens && <Aviso mensagem={erroItens} />}
          <Botao titulo="Adicionar item" variante="secundaria" onPress={() => append({ ...ITEM_VAZIO })} />

          <Text style={styles.secao}>Totais</Text>
          <View style={styles.card}>
            <View style={styles.soma}>
              <Text style={styles.rotuloSoma}>Soma dos itens</Text>
              <Text style={styles.valorSoma}>{formatarMoeda(soma)}</Text>
            </View>
            <View style={styles.linha}>
              <Controller
                control={control}
                name="desconto"
                render={({ field }) => (
                  <CampoTexto
                    rotulo="Desconto (R$)"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    erro={errors.desconto?.message}
                    estilo={styles.coluna}
                  />
                )}
              />
              <Controller
                control={control}
                name="valor_total"
                render={({ field }) => (
                  <CampoTexto
                    rotulo="Valor pago (R$)"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    keyboardType="decimal-pad"
                    erro={errors.valor_total?.message}
                    estilo={styles.coluna}
                  />
                )}
              />
            </View>
            {divergencia !== null && (
              <Aviso
                tipo="alerta"
                mensagem={`O valor pago difere da soma dos itens menos o desconto em ${formatarMoeda(Math.abs(divergencia))}. Confira os valores.`}
              />
            )}
          </View>
        </ScrollView>

        <View style={styles.rodape}>
          {erroEnvio && <Aviso mensagem={erroEnvio} />}
          <Botao titulo="Salvar" onPress={salvar} carregando={isSubmitting} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Cores.fundo },
  conteudo: { padding: Espaco.md, gap: Espaco.md, paddingBottom: Espaco.xl },
  secao: { fontSize: Fonte.media, fontWeight: '600', color: Cores.texto, marginTop: Espaco.sm },
  card: {
    backgroundColor: Cores.superficie,
    borderRadius: Raio.md,
    borderWidth: 1,
    borderColor: Cores.borda,
    padding: Espaco.md,
    gap: Espaco.md,
  },
  soma: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  rotuloSoma: { fontSize: Fonte.normal, color: Cores.textoSecundario },
  valorSoma: { fontSize: Fonte.media, fontWeight: '600', color: Cores.texto },
  linha: { flexDirection: 'row', gap: Espaco.md },
  coluna: { flex: 1 },
  rodape: {
    padding: Espaco.md,
    gap: Espaco.sm,
    backgroundColor: Cores.superficie,
    borderTopWidth: 1,
    borderTopColor: Cores.borda,
  },
});
