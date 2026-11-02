import { type Control, Controller, type FieldErrors } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CampoTexto } from '@/components/CampoTexto';
import { ALTURA_TOQUE, Cores, Espaco, Fonte, Raio } from '@/constants/theme';
import type { NotaFormulario } from '@/nota/formulario';

type Props = {
  indice: number;
  control: Control<NotaFormulario>;
  erros?: FieldErrors<NotaFormulario>['itens'];
  onRemover: () => void;
};

export function ItemCard({ indice, control, erros, onRemover }: Props) {
  const erro = erros?.[indice];
  const numero = indice + 1;

  return (
    <View style={styles.card}>
      <View style={styles.cabecalho}>
        <Text style={styles.titulo}>Item {numero}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remover item ${numero}`}
          onPress={onRemover}
          hitSlop={8}
          style={styles.remover}>
          <Text style={styles.textoRemover}>Remover</Text>
        </Pressable>
      </View>

      <Controller
        control={control}
        name={`itens.${indice}.produto`}
        render={({ field }) => (
          <CampoTexto
            rotulo="Produto"
            accessibilityLabel={`Produto do item ${numero}`}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoCapitalize="characters"
            erro={erro?.produto?.message}
          />
        )}
      />

      <View style={styles.linha}>
        <Controller
          control={control}
          name={`itens.${indice}.quantidade`}
          render={({ field }) => (
            <CampoTexto
              rotulo="Quantidade"
              accessibilityLabel={`Quantidade do item ${numero}`}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="decimal-pad"
              erro={erro?.quantidade?.message}
              estilo={styles.coluna}
            />
          )}
        />
        <Controller
          control={control}
          name={`itens.${indice}.unidade`}
          render={({ field }) => (
            <CampoTexto
              rotulo="Unidade"
              accessibilityLabel={`Unidade do item ${numero}`}
              value={field.value}
              onChangeText={(texto) => field.onChange(texto.toUpperCase())}
              onBlur={field.onBlur}
              autoCapitalize="characters"
              maxLength={5}
              placeholder="UN"
              erro={erro?.unidade?.message}
              estilo={styles.coluna}
            />
          )}
        />
      </View>

      <View style={styles.linha}>
        <Controller
          control={control}
          name={`itens.${indice}.preco_unitario`}
          render={({ field }) => (
            <CampoTexto
              rotulo="Preço unitário (R$)"
              accessibilityLabel={`Preço unitário do item ${numero}`}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="decimal-pad"
              erro={erro?.preco_unitario?.message}
              estilo={styles.coluna}
            />
          )}
        />
        <Controller
          control={control}
          name={`itens.${indice}.valor_total`}
          render={({ field }) => (
            <CampoTexto
              rotulo="Valor total (R$)"
              accessibilityLabel={`Valor total do item ${numero}`}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="decimal-pad"
              erro={erro?.valor_total?.message}
              estilo={styles.coluna}
            />
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Cores.superficie,
    borderRadius: Raio.md,
    borderWidth: 1,
    borderColor: Cores.borda,
    padding: Espaco.md,
    gap: Espaco.md,
  },
  cabecalho: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titulo: { fontSize: Fonte.normal, fontWeight: '600', color: Cores.texto },
  remover: { minHeight: ALTURA_TOQUE, justifyContent: 'center', paddingHorizontal: Espaco.sm },
  textoRemover: { color: Cores.perigo, fontWeight: '600' },
  linha: { flexDirection: 'row', gap: Espaco.md },
  coluna: { flex: 1 },
});
