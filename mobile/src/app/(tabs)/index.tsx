import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aviso } from '@/components/Aviso';
import { BarraAcoes } from '@/components/BarraAcoes';
import { Botao } from '@/components/Botao';
import { CabecalhoTela } from '@/components/CabecalhoTela';
import { EstadoVazio } from '@/components/EstadoVazio';
import { Cores, Espaco, Raio } from '@/constants/theme';
import { useNotaStore } from '@/nota/store';
import { prepararImagem } from '@/utils/imagem';

type Origem = 'camera' | 'galeria';

const OPCOES: ImagePicker.ImagePickerOptions = {
  mediaTypes: 'images',
  quality: 1,
  // Recortar só o cupom melhora bastante o OCR
  allowsEditing: true,
};

export default function UploadScreen() {
  const imagem = useNotaStore((s) => s.imagem);
  const definirImagem = useNotaStore((s) => s.definirImagem);
  const limpar = useNotaStore((s) => s.limpar);
  const [preparando, setPreparando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [semPermissao, setSemPermissao] = useState(false);

  async function escolher(origem: Origem) {
    setErro(null);
    setSemPermissao(false);

    if (origem === 'camera') {
      const permissao = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissao.granted) {
        setSemPermissao(true);
        return;
      }
    }

    const resultado =
      origem === 'camera'
        ? await ImagePicker.launchCameraAsync(OPCOES)
        : await ImagePicker.launchImageLibraryAsync(OPCOES);
    if (resultado.canceled) return;

    setPreparando(true);
    try {
      definirImagem(await prepararImagem(resultado.assets[0]));
    } catch {
      setErro('Não foi possível abrir a foto. Tente outra imagem.');
    } finally {
      setPreparando(false);
    }
  }

  return (
    <SafeAreaView style={styles.tela} edges={['top']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <CabecalhoTela
          titulo="Nova nota"
          subtitulo="Envie a foto do cupom fiscal para extrair os dados da compra."
        />

        {imagem ? (
          <Image
            source={{ uri: imagem.uri }}
            style={styles.previa}
            contentFit="contain"
            accessibilityLabel="Foto da nota selecionada"
          />
        ) : (
          <EstadoVazio
            icone="file-text"
            titulo="Nenhuma foto selecionada"
            mensagem="Fotografe o cupom inteiro, bem iluminado e sem dobras. Depois recorte só a nota."
            estilo={styles.vazio}
          />
        )}

        {semPermissao && (
          <View style={styles.permissao}>
            <Aviso mensagem="Sem permissão para usar a câmera. Libere o acesso nas configurações do aparelho." />
            <Botao titulo="Abrir configurações" variante="secundaria" onPress={() => Linking.openSettings()} />
          </View>
        )}
        {erro && <Aviso mensagem={erro} />}
      </ScrollView>

      <BarraAcoes>
        {imagem ? (
          <>
            <Botao titulo="Processar nota" icone="arrow-right" onPress={() => router.push('/processando')} desabilitado={preparando} />
            <Botao titulo="Trocar foto" icone="refresh-cw" variante="secundaria" onPress={limpar} desabilitado={preparando} />
          </>
        ) : (
          <>
            <Botao titulo="Tirar foto" icone="camera" onPress={() => escolher('camera')} carregando={preparando} />
            <Botao titulo="Escolher da galeria" icone="image" variante="secundaria" onPress={() => escolher('galeria')} desabilitado={preparando} />
          </>
        )}
      </BarraAcoes>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Cores.fundo },
  conteudo: { flexGrow: 1, paddingHorizontal: Espaco.tela, paddingVertical: Espaco.lg, gap: Espaco.lg },
  vazio: { flex: 1, minHeight: 280 },
  previa: { width: '100%', aspectRatio: 3 / 4, borderRadius: Raio.lg, backgroundColor: Cores.divisor },
  permissao: { gap: Espaco.sm },
});
