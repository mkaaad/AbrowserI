import asyncio
import os
import sys
from browser_use import Agent, Tools
from browser_use.browser import BrowserProfile, BrowserSession
from browser_use.llm import ChatDeepSeek,ChatOpenAI
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from dotenv import load_dotenv
from app.result_capture import set_log_callback
router = APIRouter()
class Message(BaseModel):
    message: str
# 聊天接口：POST /chat
@router.post("/")
def chat(body: Message):
    
    user_msg = body.message
    asyncio.run(run_browser_use(user_msg))
    return {
        "code": 200,
        "message": user_msg,
        "reply": "browser use执行完毕！"
        }

# WebSocket 接口
@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    
    # 跟踪连接状态
    ws_connected = True
    
    # 获取当前事件循环（在WebSocket处理程序中运行）
    import asyncio
    current_loop = asyncio.get_running_loop()
    
    # 设置日志回调，将result_capture中的日志发送到WebSocket
    def log_callback(msg):
        nonlocal ws_connected
        if not ws_connected:
            return
        try:
            # 使用 run_coroutine_threadsafe 确保协程在正确的事件循环中执行
            future = asyncio.run_coroutine_threadsafe(
                websocket.send_json({"log": msg}),
                current_loop
            )
            # 可以忽略 future 结果，如果发送失败，会在 future 中记录异常
        except Exception as e:
            # 如果发送失败，标记连接断开
            print(f"Log callback error: {e}")
            ws_connected = False
    
    set_log_callback(log_callback)
    
    try:
        while True:
            data = await websocket.receive_json()
            if "message" not in data:
                # 静默忽略错误消息
                continue
            task = data["message"]
            # 执行任务（日志通过log_callback发送）
            try:
                await run_browser_use(task)
            except Exception as e:
                # 任务执行失败，但不关闭WebSocket连接
                print(f"Task execution error: {e}")
    except WebSocketDisconnect:
        print("Client disconnected")
        ws_connected = False
    except Exception as e:
        print(f"WebSocket error: {e}")
        ws_connected = False
        try:
            await websocket.close()
        except:
            pass  # 忽略任何关闭异常，连接可能已经断开
    finally:
        # 清理回调
        ws_connected = False
        set_log_callback(None)
udp_port=0
def init_udp_port(port):
    load_dotenv()
    global udp_port
    udp_port=port
async def run_browser_use(task):
    browser_session = BrowserSession(
            browser_profile=BrowserProfile(cdp_url=f'http://localhost:{udp_port}', is_local=True))
    tools = Tools()
    #llm = ChatDeepSeek(
	#	base_url='https://api.deepseek.com/v1',
	#	model='deepseek-chat',
    #    api_key=os.getenv("DPSK_API_KEY"),
	#)
    llm = ChatOpenAI(
            model='qwen3.5-flash', 
            api_key=os.getenv("API_KEY"),
            base_url="https://dashscope.aliyuncs.com/compatible-mode/v1",
            )
    agent = Agent(
		task=task,
		llm=llm,
		tools=tools,
		browser_session=browser_session,
	)

    await agent.run()

