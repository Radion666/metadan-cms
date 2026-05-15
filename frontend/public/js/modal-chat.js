// modal-chat.js — управление чатом в модалке
(function() {
    let currentStep = 'captcha';   // captcha, name, problem, contact, done
    let userData = {
        name: '',
        problem: '',
        contact: ''
    };
    let chatMessages, chatInput, sendBtn;

    function addMessage(text, isUser = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${isUser ? 'user' : 'bot'}`;
        msgDiv.textContent = text;
        chatMessages.appendChild(msgDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function processUserInput(input) {
        input = input.trim();
        if (!input) {
            addMessage('Пожалуйста, введите ответ.', false);
            return false;
        }

        switch (currentStep) {
            case 'captcha':
                if (input === '8') {
                    addMessage('Верно! Как вас зовут?', false);
                    currentStep = 'name';
                } else {
                    addMessage('Неверно. Попробуйте ещё раз: сколько будет 5 + 3?', false);
                }
                break;
            case 'name':
                if (input.length < 2) {
                    addMessage('Введите имя (минимум 2 символа)', false);
                    return false;
                }
                userData.name = input;
                addMessage(`Приятно познакомиться, ${userData.name}! Опишите коротко, с какой проблемой или задачей вы к нам?`, false);
                currentStep = 'problem';
                break;
            case 'problem':
                if (input.length < 5) {
                    addMessage('Опишите чуть подробнее (минимум 5 символов)', false);
                    return false;
                }
                userData.problem = input;
                addMessage('Спасибо. Оставьте телефон или email, чтобы мы могли связаться:', false);
                currentStep = 'contact';
                break;
            case 'contact':
                const isEmail = input.includes('@') && input.includes('.');
                const isPhone = /[\d\+\-\(\)]{5,}/.test(input);
                if (!isEmail && !isPhone) {
                    addMessage('Пожалуйста, введите корректный email или телефон.', false);
                    return false;
                }
                userData.contact = input;
                addMessage('✅ Отлично! Ваши данные получены. Мы свяжемся с вами в ближайшее время.', false);
                currentStep = 'done';
                console.log('Данные пользователя:', userData);
                chatInput.disabled = true;
                sendBtn.disabled = true;
                break;
            default:
                return false;
        }
        return true;
    }

    function onSend() {
        const text = chatInput.value;
        if (!text) return;
        addMessage(text, true);
        chatInput.value = '';
        processUserInput(text);
    }

    function initChat() {
        chatMessages = document.getElementById('chatMessages');
        chatInput = document.getElementById('chatInput');
        sendBtn = document.getElementById('chatSendBtn');

        // Если хотя бы один элемент отсутствует – выходим, observer попробует позже
        if (!chatMessages || !chatInput || !sendBtn) return false;

        // Убираем старые обработчики, чтобы не навешивать повторно
        sendBtn.removeEventListener('click', onSend);
        chatInput.removeEventListener('keypress', onKeyPress);
        sendBtn.addEventListener('click', onSend);
        chatInput.addEventListener('keypress', onKeyPress);

        // Прокручиваем вниз, чтобы первое сообщение оказалось внизу
        chatMessages.scrollTop = chatMessages.scrollHeight;
        chatInput.focus();
        return true;
    }

    function onKeyPress(e) {
        if (e.key === 'Enter') onSend();
    }

    // Используем MutationObserver, который будет ждать появления всех трёх элементов
    const observer = new MutationObserver(() => {
        if (initChat()) {
            observer.disconnect(); // отключаем только когда всё готово
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Также проверяем сразу (на случай, если модалка уже открыта)
    if (document.readyState !== 'loading') {
        initChat();
    }
})();