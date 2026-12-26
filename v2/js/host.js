'use strict';

window.PeachHost = {
  ready: Promise.resolve(false), level: 'orb', hosted: false, alone: true, entry: 'list', leaveLabel: '退出游戏',
  async finish() {}, close() { return false; }
};
