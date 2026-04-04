import asyncio
import os
from browser_use import Agent, Tools
from browser_use.browser import BrowserProfile, BrowserSession
from browser_use.llm import ChatDeepSeek,ChatDeepSeek
from fastapi import APIRouter
from pydantic import BaseModel
from dotenv import load_dotenv
router = APIRouter()
class Message(BaseModel):
    message: str
# 聊天接口：POST /chat
@router.post("/")
def chat(body: Message):
    
    user_msg = body.message

    #background_tasks.add_task(run_browser_use,user_msg)
    asyncio.run(run_browser_use(user_msg))
    return {
        "code": 200,
        "message": user_msg,
        "reply": "browser use执行完毕！"
        }
udp_port=0
def init_udp_port(port):
    load_dotenv()
    global udp_port
    udp_port=port
async def run_browser_use(task):
    browser_session = BrowserSession(
            browser_profile=BrowserProfile(cdp_url=f'http://localhost:{udp_port}', is_local=True))
    tools = Tools()
    llm = ChatDeepSeek(
		base_url='https://api.deepseek.com/v1',
		model='deepseek-chat',
        api_key=os.getenv("DPSK_API_KEY"),
	)
    #llm = ChatOpenAI(
    #        model='qwen3.5-flash', 
    #        api_key=os.getenv("API_KEY"),
    #        base_url="https://dashscope.aliyuncs.com/compatible-mode/v1",
    #        )
    agent = Agent(
		task=task,
		llm=llm,
		tools=tools,
		browser_session=browser_session,
	)

    await agent.run()

