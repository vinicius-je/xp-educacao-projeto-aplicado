import { Feather } from '@expo/vector-icons';
import { type ComponentRef, type Ref, useState } from 'react';
import { StyleSheet, Text, TextInput, type TextInputProps, View, type ViewStyle } from 'react-native';

import { ALTURA_TOQUE, Cores, Espaco, Fonte, Raio } from '@/constants/theme';
import type { OrigemCampo } from '@/nota/formulario';

export type CampoTextoProps = Omit<TextInputProps, 'style'> & {
  rotulo: string;
  erro?: string;
  /** Destaca valor editado pelo usuário ou não reconhecido na foto. */
  origem?: OrigemCampo;
  estilo?: ViewStyle;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

const MENSAGEM_AUSENTE = 'Não encontrado na foto. Preencha se souber.';

export function CampoTexto({ rotulo, erro, origem = 'extraido', estilo, ref, onFocus, onBlur, ...input }: CampoTextoProps) {
  const [focado, setFocado] = useState(false);
  const ausente = !erro && origem === 'ausente';
  const editado = !erro && origem === 'editado';
  const mensagem = erro ?? (ausente ? MENSAGEM_AUSENTE : undefined);
  const corMensagem = erro ? Cores.perigo : Cores.alerta;

  return (
    <View style={[styles.container, estilo]}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={rotulo}
        accessibilityHint={mensagem ?? (editado ? 'Valor editado por você' : undefined)}
        placeholderTextColor={Cores.textoSecundario}
        style={[
          styles.input,
          ausente && styles.inputAusente,
          focado && styles.inputFocado,
          erro ? styles.inputErro : null,
        ]}
        onFocus={(e) => {
          setFocado(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocado(false);
          onBlur?.(e);
        }}
        {...input}
      />
      {mensagem ? (
        <View style={styles.mensagem} accessibilityLiveRegion="polite">
          <Feather name={erro ? 'alert-circle' : 'help-circle'} size={14} color={corMensagem} style={styles.icone} />
          <Text style={[styles.textoMensagem, { color: corMensagem }]}>{mensagem}</Text>
        </View>
      ) : editado ? (
        <View style={styles.mensagem}>
          <Feather name="edit-2" size={12} color={Cores.primaria} style={styles.icone} />
          <Text style={[styles.textoMensagem, { color: Cores.primaria }]}>Editado</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Espaco.xs + 2 },
  rotulo: { fontSize: Fonte.pequena, color: Cores.textoSecundario, fontWeight: '500' },
  input: {
    minHeight: ALTURA_TOQUE,
    borderWidth: 1,
    borderColor: Cores.bordaCampo,
    borderRadius: Raio.sm,
    paddingHorizontal: Espaco.md,
    fontSize: Fonte.normal,
    color: Cores.texto,
    backgroundColor: Cores.superficie,
  },
  inputAusente: { borderColor: Cores.bordaAlerta, backgroundColor: Cores.fundoAlerta },
  inputFocado: { borderColor: Cores.primaria },
  inputErro: { borderColor: Cores.perigo },
  mensagem: { flexDirection: 'row', gap: Espaco.xs + 2 },
  icone: { marginTop: 3 },
  textoMensagem: { flex: 1, fontSize: Fonte.pequena, lineHeight: 20 },
});
