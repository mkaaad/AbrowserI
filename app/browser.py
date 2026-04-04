import random
import socket
import subprocess
import psutil

# ========= 自定义你的浏览器路径 =========
BROWSER_PATH = r"./chrome/chrome"
# ========================================

def get_random_available_port(start=9000, end=65535):
    while True:
        port = random.randint(start, end)
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(0.5)
            if s.connect_ex(("127.0.0.1", port)) != 0:
                return port

def start_browser():
    cdp_port = get_random_available_port()
    args = [
        BROWSER_PATH,
        f"--remote-debugging-port={cdp_port}",
        "--remote-allow-origins=*",
        "--no-first-run",
        "--no-default-browser-check",
        "--load-extension=./extension",
        "--no-sandbox",
        "--log-level=3"
    ]
    proc = subprocess.Popen(args)
    print(f"✅ 浏览器已启动 | CDP端口: {cdp_port} | PID: {proc.pid}")
    return cdp_port, proc.pid

def is_browser_running(pid):
    try:
        p = psutil.Process(pid)
        return p.is_running() and p.status() != psutil.STATUS_ZOMBIE
    except (psutil.NoSuchProcess, psutil.AccessDenied):
        return False

