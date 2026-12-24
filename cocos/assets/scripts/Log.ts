/**
 * 调试日志总开关。
 * 开：触摸、按钮、关键动作都记一条（浏览器控制台 + 屏幕左上角日志条）。
 * 关：全部丢弃，一行都不输出。
 * 开关状态存在 localStorage（键 qixia.log），重开页面保持。
 */

import { sys } from 'cc';

const KEY = 'qixia.log';
const MAX = 80;

export const Log = {
    on: false,
    lines: [] as string[],

    init() {
        try {
            this.on = sys.localStorage.getItem(KEY) === '1';
        } catch (e) {
            this.on = false;
        }
    },

    toggle(): boolean {
        this.on = !this.on;
        try {
            sys.localStorage.setItem(KEY, this.on ? '1' : '0');
        } catch (e) { /* 隐私模式忽略 */ }
        if (!this.on) this.lines.length = 0;
        return this.on;
    },

    clear() {
        this.lines.length = 0;
    },

    add(tag: string, msg = '') {
        if (!this.on) return;
        const d = new Date();
        const p = (n: number) => (n < 10 ? '0' + n : '' + n);
        const line = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} [${tag}] ${msg}`;
        this.lines.push(line);
        if (this.lines.length > MAX) this.lines.shift();
        // eslint-disable-next-line no-console
        console.log(line);
    },
};