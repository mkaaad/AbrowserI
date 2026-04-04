import logging
import threading
import time
import markdown

log_callback = None  # 回调函数，用于广播日志

def set_log_callback(callback):
    global log_callback
    log_callback = callback

class CaptureFinalResultFilter(logging.Filter):
    def filter(self, record):
        msg = record.getMessage()
        if "Final Result:" in msg:
            lines = msg.split("\n")
            for idx,line in enumerate(lines) :
                if "Final Result" in line:
                    out=lines[idx+1:]
                    msg="\n\n".join(out)
                    break
            if log_callback is not None:
                try:
                    # 尝试将结果转换为HTML（假设是markdown格式）
                    html_result = markdown.markdown(msg)
                    log_callback(html_result)
                except Exception:
                    # 如果转换失败，发送原始文本
                    log_callback(f"<pre>{msg}</pre>")
        return True

# ===================== 后台持续安装过滤器 =====================
def install_capture_filter():
    filter_inst = CaptureFinalResultFilter()
    
    while True:
        try:
            # 给所有已注册 logger 加过滤器
            for name in logging.root.manager.loggerDict:
                logger = logging.getLogger(name)
                # 避免重复添加
                if not any(isinstance(f, CaptureFinalResultFilter) for f in logger.filters):
                    logger.addFilter(filter_inst)
            
            # 根日志也加
            root = logging.getLogger()
            if not any(isinstance(f, CaptureFinalResultFilter) for f in root.filters):
                root.addFilter(filter_inst)
                
        except:
            pass
        time.sleep(1)

# 启动后台线程
def start_capture_final_result():
    t = threading.Thread(target=install_capture_filter, daemon=True)
    t.start()
    print("✅ 已启动：自动捕获 Final Result → Task completed 之间的日志")



