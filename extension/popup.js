document.addEventListener('DOMContentLoaded', function () {
	const messageTextarea = document.getElementById('message');
	const sendButton = document.getElementById('send');
	const clearButton = document.getElementById('clear');
	const loadingIndicator = document.getElementById('loading');
	const statusDiv = document.getElementById('status');

	let abortController = null;
	let isSending = false;

	// 1. 定义随机提示词库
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

	// 2. 初始化：页面加载时随机设置一个 Placeholder
	function refreshPlaceholder() {
		const randomIndex = Math.floor(Math.random() * randomPrompts.length);
		messageTextarea.placeholder = randomPrompts[randomIndex];
		messageTextarea.dataset.currentPrompt = randomPrompts[randomIndex];
	}

	refreshPlaceholder(); // 执行初始化

	function switchToSendingState() {
		isSending = true;
		const btnText = sendButton.querySelector('.btn-text');
		if (btnText) btnText.textContent = 'BU操作中';
		clearButton.textContent = '终止';
		messageTextarea.disabled = true;
		loadingIndicator.style.display = 'flex';
		sendButton.disabled = true;
		const btnProgress = sendButton.querySelector('.btn-progress');
		if (btnProgress) {
			btnProgress.style.display = 'block';
			btnProgress.style.width = '0%';
			setTimeout(() => {
				if (btnProgress) btnProgress.style.width = '100%';
			}, 10);
		}
		updateStatus('BU操作中');
	}

	function resetButtonState() {
		isSending = false;
		const btnText = sendButton.querySelector('.btn-text');
		if (btnText) btnText.textContent = '发送';
		clearButton.textContent = '清空';
		messageTextarea.disabled = false;
		loadingIndicator.style.display = 'none';
		sendButton.disabled = false;
		const btnProgress = sendButton.querySelector('.btn-progress');
		if (btnProgress) {
			btnProgress.style.width = '0%';
			btnProgress.style.display = 'none';
		}
		abortController = null;

		// 3. 发送完或重置后，可以更新一下 Placeholder，换个花样
		if (messageTextarea.value === '') {
			refreshPlaceholder();
		}
	}

	sendButton.addEventListener('click', async function () {
		if (isSending) return;

		let message = messageTextarea.value.trim();

		// 4. 如果用户没输，就取 Placeholder 同步的那个随机词
		if (!message) {
			message = messageTextarea.dataset.currentPrompt;
			// 选做：把这个词填入框内显示出来
			messageTextarea.value = message;
		}

		const url = 'http://localhost:3000';
		switchToSendingState();
		abortController = new AbortController();

		try {
			const response = await fetch(url, {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({message: message}),
				signal: abortController.signal
			});

			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			await response.text();
			updateStatus('发送成功');
		} catch (error) {
			if (error.name === 'AbortError') {
				updateStatus('请求已终止');
			} else {
				updateStatus('发送失败: ' + error.message);
			}
		} finally {
			resetButtonState();
		}
	});

	clearButton.addEventListener('click', function () {
		if (isSending && abortController) {
			abortController.abort();
			updateStatus('正在终止请求...');
		} else {
			messageTextarea.value = '';
			refreshPlaceholder(); // 清空时顺便换个随机词
			updateStatus('已清空');
		}
	});

	function updateStatus(text) {
		statusDiv.textContent = text;
	}
});
