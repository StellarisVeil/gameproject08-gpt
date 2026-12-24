#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""build/web-mobile 的本地预览服务（强制不缓存）。

为什么不用 py -m http.server：
    Cocos 构建产物的入口固定叫 assets/main/index.js，名字不变，
    浏览器就会一直用旧缓存，导致"改了代码打开还是旧画面"。
    这里给所有响应加 no-store，刷新即最新；端口被占时自动顺延，
    并把实际地址打印/打开。

用法：
    py tools/serve.py             # 从 8124 起找空端口，并自动打开浏览器
    py tools/serve.py 9000 --no-open
"""

import functools
import http.server
import os
import socketserver
import sys
import webbrowser

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'web-mobile'))
MAX_TRIES = 12


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    start = int(args[0]) if args else 8124
    auto_open = '--no-open' not in sys.argv

    if not os.path.isdir(ROOT):
        print('找不到构建产物，先在 Cocos 里构建 web-mobile：')
        print('  ' + ROOT)
        return 1

    handler = functools.partial(Handler, directory=ROOT)
    httpd = None
    port = start
    for port in range(start, start + MAX_TRIES):
        try:
            httpd = Server(('127.0.0.1', port), handler)
            break
        except OSError:
            continue
    if httpd is None:
        print('端口 %d-%d 都被占用，先关掉旧的预览服务。' % (start, start + MAX_TRIES - 1))
        return 1

    url = 'http://127.0.0.1:%d/index.html' % port
    print('预览地址：%s' % url)
    print('（已禁用缓存，改完重新构建后直接刷新即可；Ctrl+C 结束）')
    if auto_open:
        webbrowser.open(url)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print('\n已停止')
    finally:
        httpd.server_close()
    return 0


if __name__ == '__main__':
    raise SystemExit(main())