import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { Cores, Espaco, Fonte, Raio } from '@/constants/theme';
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
    <SafeAreaView style={styles.tela} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        {imagem ? (
          <Image
            source={{ uri: imagem.uri }}
            style={styles.previa}
            contentFit="contain"
            accessibilityLabel="Foto da nota selecionada"
          />
        ) : (
          <View style={styles.vazio}>
            <Text style={styles.titulo}>Envie a foto do cupom fiscal</Text>
            <Text style={styles.dica}>
              Fotografe o cupom inteiro, bem iluminado e sem dobras. Depois recorte só a nota.
            </Text>
          </View>
        )}

        {semPermissao && (
          <View style={styles.permissao}>
            <Aviso mensagem="Sem permissão para usar a câmera. Libere o acesso nas configurações do aparelho." />
            <Botao titulo="Abrir configurações" variante="secundaria" onPress={() => Linking.openSettings()} />
          </View>
        )}
        {erro && <Aviso mensagem={erro} />}
      </ScrollView>

      <View style={styles.acoes}>
        {imagem ? (
          <>
            <Botao titulo="Processar nota" onPress={() => router.push('/processando')} desabilitado={preparando} />
            <Botao titulo="Trocar foto" variante="secundaria" onPress={limpar} desabilitado={preparando} />
          </>
        ) : (
          <>
            <Botao titulo="Tirar foto" onPress={() => escolher('camera')} carregando={preparando} />
            <Botao titulo="Escolher da galeria" variante="secundaria" onPress={() => escolher('galeria')} desabilitado={preparando} />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Cores.fundo },
  conteudo: { flexGrow: 1, padding: Espaco.md, gap: Espaco.md },
  vazio: {
    flex: 1,
    minHeight: 280,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Espaco.sm,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Cores.borda,
    borderRadius: Raio.lg,
    padding: Espaco.lg,
  },
  titulo: { fontSize: Fonte.media, fontWeight: '600', color: Cores.texto, textAlign: 'center' },
  dica: { fontSize: Fonte.normal, color: Cores.textoSecundario, textAlign: 'center', lineHeight: 22 },
  previa: { width: '100%', aspectRatio: 3 / 4, borderRadius: Raio.lg, backgroundColor: Cores.borda },
  permissao: { gap: Espaco.sm },
  acoes: { padding: Espaco.md, gap: Espaco.sm, backgroundColor: Cores.superficie, borderTopWidth: 1, borderTopColor: Cores.borda },
});
