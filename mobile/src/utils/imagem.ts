import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Mesmo limite do servidor (MAX_SIDE em src/modules/process_imagem.py). */
export const LADO_MAXIMO = 2000;
const QUALIDADE_JPEG = 0.8;

export type ImagemPreparada = {
  uri: string;
  largura: number;
  altura: number;
};

/**
 * Reduz a foto para no máximo 2000px no maior lado e salva como JPEG.
 * Upload fica menor e formatos como HEIC (iPhone) viram JPEG, aceito pela API.
 */
export async function prepararImagem(foto: {
  uri: string;
  width: number;
  height: number;
}): Promise<ImagemPreparada> {
  const contexto = ImageManipulator.manipulate(foto.uri);

  if (Math.max(foto.width, foto.height) > LADO_MAXIMO) {
    contexto.resize(
      foto.width >= foto.height ? { width: LADO_MAXIMO } : { height: LADO_MAXIMO },
    );
  }

  const imagem = await contexto.renderAsync();
  const resultado = await imagem.saveAsync({ format: SaveFormat.JPEG, compress: QUALIDADE_JPEG });
  return { uri: resultado.uri, largura: resultado.width, altura: resultado.height };
}
