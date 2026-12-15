import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Toaster } from '@/components/ui/Toast';
import { Cores, Familia, Raio, Sombra, Tipo } from '@/constants/theme';

// A splash fica até a Inter carregar, para o texto não trocar de fonte na frente do usuário
void SplashScreen.preventAutoHideAsync();

const CORES_TOAST = {
  card: Cores.superficie,
  border: Cores.borda,
  foreground: Cores.texto,
  mutedForeground: Cores.textoSecundario,
  success: Cores.sucesso,
  destructive: Cores.perigo,
  info: Cores.primaria,
  warning: Cores.alerta,
};

export default function Layout() {
  // Só a regular e três pesos: cada arquivo a mais pesa no bundle
  const [fontesProntas, erroFontes] = useFonts({
    [Familia.regular]: Inter_400Regular,
    [Familia.media]: Inter_500Medium,
    [Familia.seminegrito]: Inter_600SemiBold,
    [Familia.negrito]: Inter_700Bold,
  });
  // Se a fonte falhar, o app segue com a fonte do sistema em vez de travar na splash
  const podeMostrar = fontesProntas || erroFontes !== null;

  useEffect(() => {
    if (podeMostrar) SplashScreen.hide();
  }, [podeMostrar]);

  if (!podeMostrar) return null;

  return (
    <GestureHandlerRootView style={styles.raiz}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          // Cabeçalho na cor do fundo e sem sombra: o título grande fica no conteúdo
          headerStyle: { backgroundColor: Cores.fundo },
          headerShadowVisible: false,
          headerTintColor: Cores.primaria,
          headerTitleStyle: { fontFamily: Familia.seminegrito, color: Cores.texto },
          contentStyle: { backgroundColor: Cores.fundo },
        }}>
        {/* Abas: Nova nota e Gastos. Processamento e revisão abrem por cima, sem a barra */}
        <Stack.Screen name="(tabs)" options={{ title: 'Início', headerShown: false }} />
        {/* Sem voltar pelo header durante o processamento; o botão Cancelar cuida disso */}
        <Stack.Screen
          name="processando"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen name="revisao" options={{ title: 'Revise os dados', headerTitle: '' }} />
      </Stack>
      <Toaster
        position="top"
        theme="light"
        haptics={false}
        colors={CORES_TOAST}
        toastStyle={styles.toast}
        titleStyle={styles.tituloToast}
        descriptionStyle={styles.descricaoToast}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1 },
  toast: { borderRadius: Raio.md, borderWidth: 1, ...Sombra.flutuante },
  tituloToast: Tipo.tituloCartao,
  descricaoToast: Tipo.rotulo,
});
