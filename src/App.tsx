// [AI_AUTO_VERSION_RULE]: Bất kỳ AI nào đọc hoặc sửa mã nguồn PHẢI tăng GAME_VERSION trong src/arena/gameVersion.ts thêm +0.1 so với bản trước đó (vd: 21.7 -> 21.8) và ghi chi tiết các thay đổi vào GAME_CHANGELOG.
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import ArenaApp from './arena/ArenaApp.jsx';
import GoogleAuthBridge from './arena/GoogleAuthBridge.tsx';

export default function App() {
  if (
    typeof window !== 'undefined' &&
    /^https?:$/i.test(window.location.protocol || '') &&
    new URLSearchParams(window.location.search).get('arena_auth_bridge') === '1'
  ) {
    return <GoogleAuthBridge />;
  }
  return <ArenaApp />;
}
