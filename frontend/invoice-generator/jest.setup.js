import { TextEncoder, TextDecoder } from 'util';

if (!global.TextEncoder) {
  global.TextEncoder = TextEncoder;
}
if (!global.TextDecoder) {
  global.TextDecoder = TextDecoder;
}

globalThis.__CREDORA_API_URL__ = 'http://localhost:8000';

import '@testing-library/jest-dom';
