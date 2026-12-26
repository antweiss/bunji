// Notification channels. A channel has admin(text, buttons) and user(user, text).
// WhatsApp can be added later as one more channel; nothing else needs to change.
import TelegramBot from 'node-telegram-bot-api';

export function createNotifier(channels = []) {
  let lastCalendarAlert = 0;
  const send = (method, ...args) => Promise.all(channels.map(async channel => {
    try {
      await channel[method](...args);
    } catch (error) {
      console.error(`${channel.name} notification failed:`, error.message);
    }
  }));

  return {
    channels: channels.map(c => c.name),
    admin: (text, buttons) => send('admin', text, buttons),
    user: (user, text) => send('user', user, text),
    calendarProblem(message) {
      if (Date.now() - lastCalendarAlert < 60 * 60 * 1000) return;
      lastCalendarAlert = Date.now();
      send('admin', `⚠️ Google Calendar is not working: ${message}\nReconnect it in the admin screen.`);
    }
  };
}

export function telegramChannel({ token, adminChatId }) {
  const bot = new TelegramBot(token, { polling: true });
  bot.on('polling_error', error => console.error('Telegram polling error:', error.message));
  bot.onText(/\/start/, msg => bot.sendMessage(msg.chat.id,
    `Your chat ID is ${msg.chat.id}.\nSend it to the clinic manager to receive booking updates here.`));

  return {
    name: 'telegram',
    async admin(text, buttons) {
      if (!adminChatId) return;
      const options = buttons && {
        reply_markup: { inline_keyboard: [buttons.map(b => ({ text: b.text, callback_data: b.data }))] }
      };
      await bot.sendMessage(adminChatId, text, options);
    },
    async user(user, text) {
      if (user.telegram_chat_id) await bot.sendMessage(user.telegram_chat_id, text);
    },
    // Approve / reject buttons. Only presses inside the admin chat count.
    onDecision(scheduler) {
      bot.on('callback_query', async query => {
        const reply = text => bot.answerCallbackQuery(query.id, { text }).catch(() => {});
        if (String(query.message?.chat.id) !== String(adminChatId)) return reply('Not authorized');
        const [kind, action, id] = String(query.data).split(':');
        if (kind !== 'series' || !['approve', 'reject'].includes(action)) return reply('Unknown action');
        try {
          if (action === 'approve') await scheduler.approveSeries(id);
          else scheduler.rejectSeries(id);
          const outcome = action === 'approve' ? '✅ APPROVED' : '❌ REJECTED';
          await bot.editMessageText(`${outcome}\n\n${query.message.text}`,
            { chat_id: query.message.chat.id, message_id: query.message.message_id });
          await reply(outcome);
        } catch (error) {
          console.error('Decision failed:', error.message);
          const dates = Array.isArray(error.details) ? `: ${error.details.join(', ')}` : '';
          await reply(`Failed: ${error.code || 'error'}${dates}`.slice(0, 190));
        }
      });
    }
  };
}
