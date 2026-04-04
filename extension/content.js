// 创建浮动按钮和面板
(function () {
    'use strict';

    // 配置
    const CONFIG = {
        buttonId: 'browser-use-floating-btn',
        panelId: 'browser-use-panel',
        buttonHtml: '⚡',
        buttonTitle: 'BrowserUse 消息发送器',
        zIndex: 10000,
        checkInterval: 2000, // 检查按钮是否存在的间隔（毫秒）
        maxRetries: 20 // 最大重试次数
    };

    let floatingBtn = null;
    let panel = null;
    let checkTimer = null;
    let retryCount = 0;

    // 主初始化函数
    function init() {
        // 确保页面已加载完成
        if (document.body && !document.querySelector(`#${CONFIG.buttonId}`)) {
            createButton();
            createPanel();
            startButtonWatcher();
        } else {
            // 如果按钮已存在，确保它可见
            ensureButtonVisible();
        }
    }

    // 创建浮动按钮
    function createButton() {
        floatingBtn = document.createElement('button');
        floatingBtn.id = CONFIG.buttonId;
        floatingBtn.className = 'browser-use-floating-btn';
        floatingBtn.innerHTML = CONFIG.buttonHtml;
        floatingBtn.title = CONFIG.buttonTitle;
        
        // 设置样式属性（确保即使CSS被移除也能显示）
        floatingBtn.style.position = 'fixed';
        floatingBtn.style.bottom = '30px';
        floatingBtn.style.right = '30px';
        floatingBtn.style.width = '60px';
        floatingBtn.style.height = '60px';
        floatingBtn.style.borderRadius = '50%';
        floatingBtn.style.background = 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)';
        floatingBtn.style.color = 'white';
        floatingBtn.style.border = 'none';
        floatingBtn.style.cursor = 'pointer';
        floatingBtn.style.boxShadow = '0 10px 25px rgba(99, 102, 241, 0.4)';
        floatingBtn.style.zIndex = CONFIG.zIndex;
        floatingBtn.style.display = 'flex';
        floatingBtn.style.alignItems = 'center';
        floatingBtn.style.justifyContent = 'center';
        floatingBtn.style.fontSize = '26px';
        floatingBtn.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
        floatingBtn.style.userSelect = 'none';

        // 悬停效果
        floatingBtn.addEventListener('mouseenter', () => {
            floatingBtn.style.transform = 'scale(1.1) translateY(-3px)';
            floatingBtn.style.boxShadow = '0 15px 30px rgba(99, 102, 241, 0.5)';
        });

        floatingBtn.addEventListener('mouseleave', () => {
            floatingBtn.style.transform = '';
            floatingBtn.style.boxShadow = '0 10px 25px rgba(99, 102, 241, 0.4)';
        });

        floatingBtn.addEventListener('click', togglePanel);
        
        document.body.appendChild(floatingBtn);
        retryCount = 0; // 重置重试计数
        console.log('✅ 浮动按钮已创建');
    }

    // 创建面板
    function createPanel() {
        panel = document.createElement('div');
        panel.id = CONFIG.panelId;
        panel.className = 'browser-use-panel';
        panel.innerHTML = `
            <div class="browser-use-panel-header">
                <span>BrowserUse 消息发送器</span>
                <button class="browser-use-panel-close">×</button>
            </div>
            <div class="browser-use-panel-content">
                <iframe id="browser-use-iframe" src="${chrome.runtime.getURL('popup.html')}" frameborder="0" style="width:100%; height:100%; min-height:400px;"></iframe>
            </div>
        `;

        // 设置面板样式
        panel.style.position = 'fixed';
        panel.style.bottom = '100px';
        panel.style.right = '20px';
        panel.style.width = '360px';
        panel.style.maxHeight = '500px';
        panel.style.background = 'white';
        panel.style.borderRadius = '20px';
        panel.style.boxShadow = '0 20px 50px rgba(0, 0, 0, 0.15)';
        panel.style.zIndex = CONFIG.zIndex;
        panel.style.overflow = 'hidden';
        panel.style.display = 'none';
        panel.style.flexDirection = 'column';
        panel.style.fontFamily = "'Segoe UI', system-ui, -apple-system, sans-serif";

        const closeBtn = panel.querySelector('.browser-use-panel-close');
        const iframe = panel.querySelector('#browser-use-iframe');

        closeBtn.addEventListener('click', () => {
            panel.style.display = 'none';
        });

        // 点击面板外部关闭
        panel.addEventListener('click', (e) => {
            if (e.target === panel) {
                panel.style.display = 'none';
            }
        });

        // 调整iframe高度
        function adjustIframeHeight() {
            iframe.onload = function () {
                try {
                    const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
                    const height = iframeDoc.body.scrollHeight;
                    iframe.style.height = Math.min(height, 380) + 'px';
                } catch (e) {
                    iframe.style.height = '380px';
                }
            };
            
            if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
                iframe.onload();
            }
        }

        adjustIframeHeight();
        document.body.appendChild(panel);
        console.log('✅ 面板已创建');
    }

    // 切换面板显示
    function togglePanel() {
        if (!panel) {
            createPanel(); // 如果面板丢失，重新创建
            panel.style.display = 'flex';
            return;
        }
        
        if (panel.style.display === 'none' || panel.style.display === '') {
            panel.style.display = 'flex';
            // 调整iframe高度
            const iframe = panel.querySelector('#browser-use-iframe');
            if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
                iframe.onload && iframe.onload();
            }
        } else {
            panel.style.display = 'none';
        }
    }

    // 确保按钮可见
    function ensureButtonVisible() {
        const existingBtn = document.querySelector(`#${CONFIG.buttonId}`);
        if (existingBtn) {
            // 确保按钮在最顶层
            existingBtn.style.zIndex = CONFIG.zIndex;
            existingBtn.style.display = 'flex';
            floatingBtn = existingBtn;
        }
    }

    // 启动按钮监视器
    function startButtonWatcher() {
        if (checkTimer) clearInterval(checkTimer);
        
        checkTimer = setInterval(() => {
            const btn = document.querySelector(`#${CONFIG.buttonId}`);
            if (!btn && retryCount < CONFIG.maxRetries) {
                console.log('⚠️ 按钮丢失，重新创建...');
                createButton();
                retryCount++;
            } else if (btn) {
                // 按钮存在，确保它可见且在最顶层
                ensureButtonVisible();
                retryCount = 0; // 重置计数
            }
        }, CONFIG.checkInterval);
    }

    // 处理页面变化
    function handlePageChanges() {
        // 监听DOM变化，如果按钮被移除则重新添加
        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.type === 'childList') {
                    // 检查我们的按钮是否被移除
                    const removedNodes = Array.from(mutation.removedNodes);
                    const wasButtonRemoved = removedNodes.some(node => 
                        node.id === CONFIG.buttonId || 
                        (node.querySelector && node.querySelector(`#${CONFIG.buttonId}`))
                    );
                    
                    if (wasButtonRemoved) {
                        console.log('🔧 按钮被移除，重新创建...');
                        createButton();
                    }
                    
                    // 检查我们的面板是否被移除
                    const wasPanelRemoved = removedNodes.some(node => 
                        node.id === CONFIG.panelId || 
                        (node.querySelector && node.querySelector(`#${CONFIG.panelId}`))
                    );
                    
                    if (wasPanelRemoved) {
                        console.log('🔧 面板被移除，重新创建...');
                        createPanel();
                    }
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // 初始启动
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            init();
            handlePageChanges();
        });
    } else {
        init();
        handlePageChanges();
    }

    // 处理SPA路由变化
    let lastUrl = location.href;
    new MutationObserver(() => {
        const url = location.href;
        if (url !== lastUrl) {
            lastUrl = url;
            // 延迟初始化，等待新页面内容加载
            setTimeout(() => {
                if (!document.querySelector(`#${CONFIG.buttonId}`)) {
                    console.log('🔄 页面变化，重新初始化按钮...');
                    createButton();
                    if (!document.querySelector(`#${CONFIG.panelId}`)) {
                        createPanel();
                    }
                }
            }, 1000);
        }
    }).observe(document, { subtree: true, childList: true });

    // 清理函数
    window.addEventListener('beforeunload', () => {
        if (checkTimer) clearInterval(checkTimer);
    });

})();
