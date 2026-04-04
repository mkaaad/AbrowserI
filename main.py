from contextlib import asynccontextmanager
import logging
import sys
import os
from app.result_capture import start_capture_final_result
import threading
import time

from fastapi import FastAPI
from app.browser import start_browser, is_browser_running
from app.api import init_udp_port, router
import uvicorn
def configure_logging_to_buffer(buffer):
    logger = logging.getLogger()  # 根日志（捕获所有）
    logger.handlers.clear()  # 清空默认处理器

    # 创建一个输出到 buffer 的处理器
    handler = logging.StreamHandler(buffer)
    handler.setLevel(logging.INFO)
    formatter = logging.Formatter('%(levelname)s:     %(message)s')
    handler.setFormatter(formatter)

    logger.addHandler(handler)
    logger.setLevel(logging.INFO)
# --------------------------
# 创建 FastAPI 并挂载生命周期
# --------------------------

# --------------------------
# 修复：lifespan 必须 async
# --------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 服务启动中...")

    # 1. 启动浏览器
    udp_port, browser_pid = start_browser()

    if udp_port == -1:
        print("❌ 启动浏览器失败，退出程序")
        sys.exit(1)

    print(f"✅ 浏览器启动成功，PID: {browser_pid}")
    
    init_udp_port(udp_port)
    # --------------------------
    # 2. 开启后台线程监控浏览器（不阻塞 FastAPI）
    # --------------------------
    def browser_monitor_thread():
        while True:
            if not is_browser_running(browser_pid):
                print("\n❌ 浏览器已关闭，退出全部服务")
                os._exit(0)
            time.sleep(1)

    # 启动守护线程
    thread = threading.Thread(target=browser_monitor_thread, daemon=True)
    thread.start()

    # --------------------------
    # 3. 服务运行中
    # --------------------------
    yield

    # --------------------------
    # 4. 服务关闭时清理
    # --------------------------
    print("\n🛑 服务关闭")


app = FastAPI(lifespan=lifespan)

# 挂载路由
app.include_router(router)
if __name__ == "__main__":
    # 🔥 这里指定端口运行
    start_capture_final_result()
    uvicorn.run(
        app="main:app",
        port=3000,  # 端口在这里！
        reload=False  # 生产环境必须关闭
    )
