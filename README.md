# AbrowserI - 自动化浏览器控制工具

基于 [Browser-Use](https://github.com/grayxia/browser-use) 的自动化浏览器控制工具，提供 Chrome 扩展和 Python 后端，通过 WebSocket 实时通信，将浏览器自动化结果回显给插件。

## 功能特性

- **浏览器自动化**：使用 Browser-Use 库进行网页自动化操作
- **实时通信**：后端与扩展通过 WebSocket 双向通信，实时推送日志和结果
- **Chrome 扩展**：浮动按钮快速发送任务，支持任务取消
- **结果捕获**：自动捕获浏览器自动化过程中的最终结果，转换为 HTML 格式
- **健康监控**：监控浏览器进程状态，异常退出时自动关闭服务

## 项目结构

```
AbrowserI/
├── main.py                 # FastAPI 主程序入口
├── app/
│   ├── __init__.py
│   ├── api.py             # API 路由和 WebSocket 处理
│   ├── browser.py         # 浏览器启动和管理
│   └── result_capture.py  # 日志捕获和结果处理
├── extension/             # Chrome 扩展
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   ├── popup.css
│   ├── content.js
│   ├── content.css
│   └── icons/
├── extension.crx         # 打包好的扩展文件
└── .gitignore
```

## 安装

### 1. 环境准备

确保系统已安装：
- Python 3.8+
- Chrome 浏览器（建议下载到 `./chrome/chrome` 目录）

### 2. 安装依赖

```bash
pip install fastapi uvicorn browser-use psutil markdown python-dotenv
```

或创建 `requirements.txt` 文件：

```txt
fastapi==0.104.1
uvicorn==0.24.0
browser-use==0.1.0
psutil==5.9.6
markdown==3.5.1
python-dotenv==1.0.0
pydantic==2.5.0
```

### 3. 配置 Chrome 浏览器

将 Chrome 可执行文件放在项目根目录的 `chrome/` 文件夹中：

```bash
mkdir -p chrome
# 将 Chrome 浏览器复制到 chrome/chrome
# 或者下载 Chrome 并重命名
```

**注意**：在 `app/browser.py` 中可以修改 `BROWSER_PATH` 变量来指定浏览器路径。

### 4. 环境变量

创建 `.env` 文件配置 API 密钥：

```env
API_KEY=your_openai_api_key
# 或者使用 DeepSeek
# DPSK_API_KEY=your_deepseek_api_key
```

## 运行

### 1. 启动后端服务

```bash
python main.py
```

服务将在 `http://localhost:3000` 启动，提供以下接口：
- `POST /` - 发送任务消息
- `WS /ws` - WebSocket 连接，实时接收日志和结果

### 2. 加载 Chrome 扩展

1. 打开 Chrome 浏览器，进入 `chrome://extensions/`
2. 开启右上角的「开发者模式」
3. 点击「加载已解压的扩展程序」，选择项目中的 `extension/` 文件夹
4. 或者直接安装 `extension.crx` 文件（已打包）

## 使用

### 通过扩展发送任务

1. 点击浏览器工具栏中的扩展图标，弹出浮窗
2. 输入任务描述（例如："搜索今天的天气"）
3. 点击发送，任务将发送到后端执行
4. 执行过程中的日志和最终结果会实时显示在扩展界面

### 通过 API 发送任务

```bash
curl -X POST http://localhost:3000/ \
  -H "Content-Type: application/json" \
  -d '{"message": "搜索今天的天气"}'
```

### WebSocket 连接

```javascript
// 示例：JavaScript 连接 WebSocket
const ws = new WebSocket('ws://localhost:3000/ws');

ws.onopen = () => {
  ws.send(JSON.stringify({ message: '打开百度首页' }));
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.log) {
    console.log('收到日志:', data.log);
  }
};
```

## 配置说明

### 修改浏览器路径

编辑 `app/browser.py` 中的 `BROWSER_PATH` 变量：

```python
BROWSER_PATH = r"./chrome/chrome"  # 修改为你的 Chrome 路径
```

### 更换 LLM 模型

在 `app/api.py` 中可以切换不同的 LLM 模型：

```python
# 使用 OpenAI 兼容接口
llm = ChatOpenAI(
    model='qwen3.5-flash', 
    api_key=os.getenv("API_KEY"),
    base_url="https://dashscope.aliyuncs.com/compatible-mode/v1",
)

# 或者使用 DeepSeek
# llm = ChatDeepSeek(
#     base_url='https://api.deepseek.com/v1',
#     model='deepseek-chat',
#     api_key=os.getenv("DPSK_API_KEY"),
# )
```

### 端口配置

- 后端服务端口：3000（在 `main.py` 中修改）
- 浏览器调试端口：随机 9000-65535（在 `app/browser.py` 中可调整）

## 注意事项

1. **首次运行**：确保 Chrome 浏览器路径正确，否则无法启动
2. **API 密钥**：需要在 `.env` 文件中配置有效的 LLM API 密钥
3. **浏览器版本**：建议使用最新版 Chrome，避免 CDP 协议兼容问题
4. **扩展权限**：扩展需要访问 `localhost`，确保允许本地主机权限
5. **安全警告**：生产环境请勿使用 `--no-sandbox` 参数，仅限测试环境

## 开发

### 打包扩展

```bash
# 使用 Chrome 扩展打包工具
# 或者直接使用已打包的 extension.crx
```

### 添加新功能

1. **新增 API 路由**：在 `app/api.py` 中添加路由处理函数
2. **扩展功能**：修改 `extension/` 目录下的前端文件
3. **浏览器操作**：利用 Browser-Use 的 `Agent` 和 `Tools` 类

## 故障排除

### 浏览器无法启动
- 检查 `BROWSER_PATH` 路径是否正确
- 确认 Chrome 可执行文件权限：`chmod +x chrome/chrome`
- 查看是否有其他进程占用了调试端口

### WebSocket 连接失败
- 确认后端服务是否正常运行：`curl http://localhost:3000/`
- 检查防火墙设置，允许本地 3000 端口通信
- 查看浏览器控制台错误信息

### 任务执行无响应
- 检查 `.env` 文件中的 API 密钥是否有效
- 查看后端日志输出：`python main.py` 终端窗口
- 确认网络连接，LLM API 需要可访问互联网

## 许可证

本项目基于 MIT 许可证开源。

## 致谢

- [Browser-Use](https://github.com/grayxia/browser-use) - 浏览器自动化库
- [FastAPI](https://fastapi.tiangolo.com/) - 现代 Python Web 框架
- [Chrome Extension API](https://developer.chrome.com/docs/extensions/) - Chrome 扩展开发

---

如有问题或建议，请提交 Issue 或 Pull Request。