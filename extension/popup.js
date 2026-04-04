document.addEventListener('DOMContentLoaded', function () {
    // 元素引用
    const messageTextarea = document.getElementById('message');
    const sendButton = document.getElementById('send');
    const clearButton = document.getElementById('clear');
    const logContent = document.getElementById('log-content');
    
    // WebSocket连接
    let ws = null;
    let isPopupActive = true;
    
    // 随机提示词库
    const randomPrompts = [
        "搜索今天的科技新闻并总结",
        "打开百度搜索最近的热门电影",
        "去 GitHub 搜索最火的 Python 项目",
        "帮我打开 Bilibili ",
        "搜索一下如何制作好吃的红烧肉",
        "去知乎搜索关于人工智能的深度讨论",
        "打开新浪财经查看今日股市收盘情况",
        "帮我查找附近评分最高的咖啡馆"
    ];
    
    // 初始化：页面加载时随机设置一个 Placeholder
    function refreshPlaceholder() {
        const randomIndex = Math.floor(Math.random() * randomPrompts.length);
        messageTextarea.placeholder = randomPrompts[randomIndex];
        messageTextarea.dataset.currentPrompt = randomPrompts[randomIndex];
    }
    
    refreshPlaceholder(); // 执行初始化
    
    // 标签页切换功能
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            
            // 更新活动按钮
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // 显示对应内容
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
                if (content.id === `${tab}-tab`) {
                    content.classList.add('active');
                }
            });
        });
    });
    
    // 显示log结果（只显示最新的）
    function showLogResult(htmlContent) {
        // 清空之前的内容，只显示最新的
        logContent.innerHTML = '';
        
        const resultDiv = document.createElement('div');
        resultDiv.className = 'log-result';
        resultDiv.innerHTML = htmlContent;
        logContent.appendChild(resultDiv);
        
        // 自动滚动
        logContent.scrollTop = 0;
    }
    

    
    // WebSocket 连接管理
    function connectWebSocket() {
        if (!isPopupActive) {
            return; // popup已关闭，不再连接
        }
        
        if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) {
            return;
        }
        
        const wsUrl = 'ws://localhost:3000/ws';
        ws = new WebSocket(wsUrl);
        
        ws.onopen = function () {
            // 静默连接，不显示任何消息
        };
        
        ws.onmessage = function (event) {
            try {
                const data = JSON.parse(event.data);
                // 只处理log消息
                if (data.log) {
                    showLogResult(data.log);
                }
                // 忽略其他消息类型（status, error等）
            } catch (e) {
                // 忽略解析错误
            }
        };
        
        ws.onerror = function () {
            // 静默处理错误
        };
        
        ws.onclose = function () {
            // 只有popup仍活跃时才重连
            if (isPopupActive) {
                setTimeout(connectWebSocket, 3000);
            }
        };
    }
    
    // 页面加载时连接WebSocket
    connectWebSocket();
    
    // 发送任务
    sendButton.addEventListener('click', function () {
        let message = messageTextarea.value.trim();
        
        // 如果用户没输，就取 Placeholder 同步的那个随机词
        if (!message) {
            message = messageTextarea.dataset.currentPrompt;
            messageTextarea.value = message;
        }
        
        // 检查WebSocket连接
        if (!ws || ws.readyState !== WebSocket.OPEN) {
            // 尝试重新连接
            connectWebSocket();
            // 等待一下再发送
            setTimeout(() => {
                if (ws && ws.readyState === WebSocket.OPEN) {
                    sendTask(message);
                }
            }, 500);
            return;
        }
        
        sendTask(message);
    });
    
    function sendTask(message) {
        try {
            ws.send(JSON.stringify({ message: message }));
            // 不显示发送状态，只等待log结果
        } catch (error) {
            // 静默处理发送错误
        }
    }
    
    clearButton.addEventListener('click', function () {
        messageTextarea.value = '';
        refreshPlaceholder(); // 清空时顺便换个随机词
    });
    
    // 页面可见性变化时检查连接
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && (!ws || ws.readyState !== WebSocket.OPEN)) {
            connectWebSocket();
        }
    });
    
    // popup关闭时清理WebSocket连接
    window.addEventListener('pagehide', () => {
        isPopupActive = false;
        if (ws) {
            ws.close();
            ws = null;
        }
    });
    
    window.addEventListener('beforeunload', () => {
        isPopupActive = false;
        if (ws) {
            ws.close();
            ws = null;
        }
    });
});