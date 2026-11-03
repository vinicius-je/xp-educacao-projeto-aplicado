import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Toaster } from '@/components/ui/Toast';
import { Cores, Fonte, Raio } from '@/constants/theme';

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
  return (
    <GestureHandlerRootView style={styles.raiz}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          // Cabeçalho na cor do fundo e sem sombra: o título grande fica no conteúdo
          headerStyle: { backgroundColor: Cores.fundo },
          headerShadowVisible: false,
          headerTintColor: Cores.primaria,
          headerTitleStyle: { fontWeight: '600', color: Cores.texto },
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
  // Sombra discreta: o toast só precisa se destacar do conteúdo
  toast: {
    borderRadius: Raio.md,
    borderWidth: 1,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  tituloToast: { fontSize: Fonte.normal, fontWeight: '600' },
  descricaoToast: { fontSize: Fonte.pequena, lineHeight: 20 },
});
