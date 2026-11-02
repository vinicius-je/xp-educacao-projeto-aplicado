import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Cores } from '@/constants/theme';

export default function Layout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Cores.superficie },
          headerTintColor: Cores.texto,
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: Cores.fundo },
        }}>
        <Stack.Screen name="index" options={{ title: 'Nova nota' }} />
        {/* Sem voltar pelo header durante o processamento; o botão Cancelar cuida disso */}
        <Stack.Screen
          name="processando"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen name="revisao" options={{ title: 'Revisar nota' }} />
      </Stack>
    </>
  );
}
