import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError, RequisicaoCanceladaError } from '@/api/client';
import { extrairNota } from '@/api/notas';
import { Aviso } from '@/components/Aviso';
import { BarraAcoes } from '@/components/BarraAcoes';
import { Botao } from '@/components/Botao';
import { ScanAnimation } from '@/components/ScanAnimation';
import { Cores, Espaco, Tipo } from '@/constants/theme';
import { useNotaStore } from '@/nota/store';

// A API responde de uma vez: as mensagens só indicam que o trabalho continua
const MENSAGENS = ['Lendo a nota…', 'Reconhecendo produtos…', 'Organizando os dados…'];
const INTERVALO_MENSAGEM_MS = 2500;

export default function ProcessandoScreen() {
  const imagem = useNotaStore((s) => s.imagem);
  const definirNota = useNotaStore((s) => s.definirNota);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [indiceMensagem, setIndiceMensagem] = useState(0);

  // Sair da tela (Cancelar ou voltar do Android) aborta a requisição no cleanup
  useEffect(() => {
    if (!imagem) return;
    const controller = new AbortController();

    extrairNota(imagem.uri, controller.signal)
      .then((nota) => {
        definirNota(nota);
        router.replace('/revisao');
      })
      .catch((e: unknown) => {
        if (e instanceof RequisicaoCanceladaError) return;
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao processar a nota.');
      });

    return () => controller.abort();
  }, [imagem, tentativa, definirNota]);

  useEffect(() => {
    if (erro) return;
    const intervalo = setInterval(
      () => setIndiceMensagem((i) => (i + 1) % MENSAGENS.length),
      INTERVALO_MENSAGEM_MS,
    );
    return () => clearInterval(intervalo);
  }, [erro]);

  if (!imagem) return <Redirect href="/" />;

  function tentarNovamente() {
    setErro(null);
    setIndiceMensagem(0);
    setTentativa((t) => t + 1);
  }

  return (
    <SafeAreaView style={styles.tela}>
      <View style={styles.conteudo}>
        <ScanAnimation uri={imagem.uri} />

        {erro ? (
          <View style={styles.bloco}>
            <Text style={styles.titulo}>Não deu para ler a nota</Text>
            <Aviso mensagem={erro} />
          </View>
        ) : (
          <View style={styles.bloco} accessibilityLiveRegion="polite">
            <Animated.Text
              key={indiceMensagem}
              entering={FadeIn.duration(300)}
              exiting={FadeOut.duration(200)}
              style={styles.titulo}>
              {MENSAGENS[indiceMensagem]}
            </Animated.Text>
            <Text style={styles.dica}>Isso costuma levar alguns segundos.</Text>
          </View>
        )}
      </View>

      <BarraAcoes>
        {erro ? (
          <>
            <Botao titulo="Tentar novamente" onPress={tentarNovamente} />
            <Botao titulo="Escolher outra foto" variante="secundaria" onPress={() => router.back()} />
          </>
        ) : (
          <Botao titulo="Cancelar" variante="secundaria" onPress={() => router.back()} />
        )}
      </BarraAcoes>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Cores.fundo },
  conteudo: { flex: 1, padding: Espaco.lg, gap: Espaco.lg, justifyContent: 'center' },
  bloco: { gap: Espaco.sm, alignItems: 'center', minHeight: 72 },
  // A mensagem é o título da tela: não há outro cabeçalho aqui
  titulo: { ...Tipo.tituloTela, color: Cores.texto, textAlign: 'center' },
  dica: { ...Tipo.corpo, color: Cores.textoSecundario, textAlign: 'center' },
});
