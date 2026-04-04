// 创建浮动按钮和面板
(function () {
	'use strict';

	// 创建浮动按钮
	const floatingBtn = document.createElement('button');
	floatingBtn.className = 'browser-use-floating-btn';
	floatingBtn.innerHTML = '⚡';
	floatingBtn.title = 'BrowserUse 消息发送器';

	// 创建面板
	const panel = document.createElement('div');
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

	// 将按钮和面板添加到页面
	document.body.appendChild(floatingBtn);
	document.body.appendChild(panel);

	// 获取元素引用
	const closeBtn = panel.querySelector('.browser-use-panel-close');
	const iframe = panel.querySelector('#browser-use-iframe');

	// 切换面板显示
	floatingBtn.addEventListener('click', () => {
		panel.classList.toggle('visible');
		// 如果面板可见，调整iframe高度
		if (panel.classList.contains('visible')) {
			adjustIframeHeight();
		}
	});

	// 关闭面板
	closeBtn.addEventListener('click', () => {
		panel.classList.remove('visible');
	});

	// 点击面板外部关闭
	panel.addEventListener('click', (e) => {
		if (e.target === panel) {
			panel.classList.remove('visible');
		}
	});

	// 调整iframe高度以适应内容
	function adjustIframeHeight() {
		// 等待iframe加载
		iframe.onload = function () {
			try {
				const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
				const height = iframeDoc.body.scrollHeight;
				iframe.style.height = Math.min(height, 380) + 'px';
			} catch (e) {
				// 跨域限制，使用默认高度
				iframe.style.height = '380px';
			}
		};
		// 如果已经加载，立即调整
		if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
			iframe.onload();
		}
	}

	// 监听来自iframe的消息（如果需要）
	window.addEventListener('message', (event) => {
		// 可以处理来自popup的消息
		console.log('Message from iframe:', event.data);
	});

	// 初始调整
	adjustIframeHeight();
})();
