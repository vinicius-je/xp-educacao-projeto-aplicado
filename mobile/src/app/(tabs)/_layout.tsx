import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { Cores, Familia, Tipo } from '@/constants/theme';

export default function AbasLayout() {
  return (
    <Tabs
      screenOptions={{
        // Cada tela tem o próprio título grande
        headerShown: false,
        tabBarActiveTintColor: Cores.primaria,
        tabBarInactiveTintColor: Cores.textoSecundario,
        tabBarStyle: { backgroundColor: Cores.superficie, borderTopColor: Cores.borda },
        tabBarLabelStyle: { ...Tipo.legenda, fontFamily: Familia.seminegrito },
        sceneStyle: { backgroundColor: Cores.fundo },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Nova nota',
          tabBarIcon: ({ color, size }) => <Feather name="camera" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="gastos"
        options={{
          title: 'Gastos',
          tabBarIcon: ({ color, size }) => <Feather name="bar-chart-2" size={size} color={color as string} />,
        }}
      />
    </Tabs>
  );
}
