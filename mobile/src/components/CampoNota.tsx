import { type Control, type FieldPathByValue, useController } from 'react-hook-form';

import { CampoTexto, type CampoTextoProps } from '@/components/CampoTexto';
import { type NotaFormulario, origemDoCampo } from '@/nota/formulario';

type CaminhoTexto = FieldPathByValue<NotaFormulario, string>;

type Props = Omit<CampoTextoProps, 'value' | 'onChangeText' | 'onBlur' | 'erro' | 'origem' | 'ref'> & {
  control: Control<NotaFormulario>;
  name: CaminhoTexto;
  /** Valor lido da foto; sem ele o campo não é marcado como editado/ausente. */
  original?: string;
  /** Campo importante: avisa quando a foto não trouxe o valor. */
  sinalizarAusente?: boolean;
  /** Ajusta o texto digitado antes de guardar (máscara, maiúsculas). */
  transformar?: (texto: string) => string;
};

/** Campo do formulário da nota: liga o CampoTexto ao react-hook-form e à origem do valor. */
export function CampoNota({ control, name, original, sinalizarAusente, transformar, ...campo }: Props) {
  const {
    field: { ref, value: valor, onChange, onBlur },
    fieldState,
  } = useController({ control, name });

  return (
    <CampoTexto
      ref={ref}
      value={valor}
      onChangeText={(texto) => onChange(transformar ? transformar(texto) : texto)}
      onBlur={onBlur}
      erro={fieldState.error?.message}
      origem={origemDoCampo(valor, original, sinalizarAusente)}
      {...campo}
    />
  );
}
