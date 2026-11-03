// Reanimated e worklets não têm runtime nativo no Jest: usar os mocks oficiais
jest.mock('react-native-worklets', () => jest.requireActual('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
// Reanimated 4.7 registra o handler de eventos CSS ao iniciar, e o módulo JS usado no Jest
// lança erro nessa chamada. Sem animações CSS no app, o handler pode ser ignorado.
jest.mock('react-native-reanimated/src/css/native/proxy', () => ({
  ...jest.requireActual('react-native-reanimated/src/css/native/proxy'),
  setCSSEventHandler: () => {},
}));
jest.requireActual('react-native-gesture-handler/jestSetup');
// Ícones carregam fontes pelo registro de assets do Metro, que não existe no Jest
jest.mock('@expo/vector-icons', () => new Proxy({}, { get: () => () => null }));
