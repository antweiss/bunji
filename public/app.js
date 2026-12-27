const TEXT = {
  en: {
    dir: 'ltr', locale: 'en-GB', label: 'English', signIn: 'Sign in with Google', signInHint: 'Access is by invitation from the clinic manager.',
    about: '{name} is a room booking app for a shared clinic. Members book and cancel time slots, and the manager can sync bookings to the clinic\'s Google Calendar.',
    bookFor: 'Book for', myself: 'Myself', blockOption: 'Block (not available)', blocked: 'Blocked', blockedDone: 'Blocked.', repeatPlain: 'Repeat',
    confirmBlock: 'Block {date} at {time} for {hours} hours?', confirmBlockSeries: 'Block {date} at {time}, {times} times?',
    logout: 'Log out', privacy: 'Privacy policy', terms: 'Terms of service', book: 'Book', mine: 'My bookings', admin: 'Manage', date: 'Date', duration: 'Duration', hours: 'hours',
    taken: 'Taken', takenNone: 'The room is free all day.', you: 'You', pending: 'Waiting for approval',
    freeStarts: 'Available start times', noSlots: 'No free times for this date and duration.',
    repeat: 'Repeat (needs approval)', every1: 'Every week', every2: 'Every 2 weeks', times: 'Number of times',
    confirmBook: 'Book {date} at {time} for {hours} hours?', confirmSeries: 'Request {date} at {time}, {times} times?',
    noCancel: 'This is less than {n} hours away, so it cannot be cancelled.',
    booked: 'Booked.', requested: 'Request sent for approval.', cancel: 'Cancel', cancelAll: 'Cancel series',
    confirmCancel: 'Cancel this booking?', confirmCancelAll: 'Cancel all dates in this series that can still be cancelled?',
    cancelled: 'Cancelled.', noBookings: 'No upcoming bookings.', recurring: 'Recurring',
    cancelRule: 'Bookings can be cancelled up to {n} hours before they start.',
    requests: 'Recurring requests', noRequests: 'No requests waiting.', approve: 'Approve', reject: 'Reject',
    allBookings: 'All upcoming bookings', users: 'Users', addUser: 'Add user', editUser: 'Edit user', name: 'Name',
    email: 'Google account email', phone: 'Phone', telegram: 'Telegram chat ID', isAdmin: 'Administrator', save: 'Save',
    edit: 'Edit', deactivate: 'Deactivate', activate: 'Activate', inactive: 'Inactive', saved: 'Saved.',
    confirmDeactivate: 'Deactivate {name}? Their existing bookings stay until you cancel them.',
    openHours: 'Opening hours', calendar: 'Google Calendar', connected: 'Connected: {account}',
    notConnected: 'Not connected. Bookings are saved but not added to any calendar.', connect: 'Connect calendar',
    disconnect: 'Disconnect', noTelegram: 'Telegram is not configured.',
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    errors: {
      slot_taken: 'That time is no longer available.', too_late_to_cancel: 'It is too late to cancel.',
      series_conflict: 'These dates are not available:', too_far_ahead: 'That date is too far ahead.',
      invalid_recurrence: 'Choose between 2 and 26 times.',
      not_registered: 'This Google account is not registered. Ask the clinic manager to add you.',
      google_not_configured: 'Google sign-in has not been set up on the server.', login_failed: 'Sign-in failed. Try again.',
      calendar_permission: 'Calendar permission was not granted. Connect again and allow calendar access.',
      user_exists: 'A user with this email already exists.', invalid_user: 'Enter a name and a valid email.',
      protected_admin: 'This administrator is set on the server and cannot be changed here.',
      already_decided: 'This request was already handled.', series_expired: 'All requested dates have passed.',
      invalid_hours: 'Closing time must be after opening time.', default: 'Something went wrong.'
    }
  },
  he: {
    dir: 'rtl', locale: 'he-IL', label: 'עברית', signIn: 'כניסה עם Google', signInHint: 'הגישה בהזמנת מנהל הקליניקה בלבד.',
    about: '{name} היא מערכת להזמנת חדר בקליניקה משותפת. החברים מזמינים ומבטלים שעות, ומנהל הקליניקה יכול לסנכרן את ההזמנות ליומן Google.',
    bookFor: 'הזמנה עבור', myself: 'עצמי', blockOption: 'חסימה (לא זמין)', blocked: 'חסום', blockedDone: 'נחסם.', repeatPlain: 'הזמנה קבועה',
    confirmBlock: 'לחסום את {date} בשעה {time} ל-{hours} שעות?', confirmBlockSeries: 'לחסום את {date} בשעה {time}, {times} פעמים?',
    logout: 'יציאה', privacy: 'מדיניות פרטיות', terms: 'תנאי שימוש', book: 'הזמנה', mine: 'ההזמנות שלי', admin: 'ניהול', date: 'תאריך', duration: 'משך', hours: 'שעות',
    taken: 'תפוס', takenNone: 'החדר פנוי כל היום.', you: 'אני', pending: 'ממתין לאישור',
    freeStarts: 'שעות התחלה פנויות', noSlots: 'אין שעות פנויות בתאריך ובמשך שנבחרו.',
    repeat: 'הזמנה קבועה (דורשת אישור)', every1: 'כל שבוע', every2: 'כל שבועיים', times: 'מספר פעמים',
    confirmBook: 'להזמין את {date} בשעה {time} ל-{hours} שעות?', confirmSeries: 'לבקש את {date} בשעה {time}, {times} פעמים?',
    noCancel: 'ההזמנה מתחילה בעוד פחות מ-{n} שעות ולכן לא ניתן לבטל אותה.',
    booked: 'ההזמנה נקלטה.', requested: 'הבקשה נשלחה לאישור.', cancel: 'ביטול', cancelAll: 'ביטול הסדרה',
    confirmCancel: 'לבטל את ההזמנה?', confirmCancelAll: 'לבטל את כל המועדים בסדרה שעדיין ניתן לבטל?',
    cancelled: 'בוטל.', noBookings: 'אין הזמנות קרובות.', recurring: 'קבוע',
    cancelRule: 'ניתן לבטל עד {n} שעות לפני תחילת ההזמנה.',
    requests: 'בקשות להזמנה קבועה', noRequests: 'אין בקשות ממתינות.', approve: 'אישור', reject: 'דחייה',
    allBookings: 'כל ההזמנות הקרובות', users: 'משתמשים', addUser: 'הוספת משתמש', editUser: 'עריכת משתמש', name: 'שם',
    email: 'כתובת חשבון Google', phone: 'טלפון', telegram: 'מזהה צ׳אט בטלגרם', isAdmin: 'מנהל', save: 'שמירה',
    edit: 'עריכה', deactivate: 'השבתה', activate: 'הפעלה', inactive: 'מושבת', saved: 'נשמר.',
    confirmDeactivate: 'להשבית את {name}? ההזמנות הקיימות יישארו עד שתבטלו אותן.',
    openHours: 'שעות פעילות', calendar: 'יומן Google', connected: 'מחובר: {account}',
    notConnected: 'לא מחובר. הזמנות נשמרות אך לא מתווספות ליומן.', connect: 'חיבור יומן',
    disconnect: 'ניתוק', noTelegram: 'טלגרם לא מוגדר.',
    days: ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'],
    errors: {
      slot_taken: 'השעה הזו כבר לא פנויה.', too_late_to_cancel: 'מאוחר מדי לבטל.',
      series_conflict: 'התאריכים הבאים אינם פנויים:', too_far_ahead: 'התאריך רחוק מדי.',
      invalid_recurrence: 'יש לבחור בין 2 ל-26 פעמים.',
      not_registered: 'חשבון Google הזה אינו רשום. בקשו ממנהל הקליניקה להוסיף אתכם.',
      google_not_configured: 'הכניסה עם Google לא הוגדרה בשרת.', login_failed: 'הכניסה נכשלה. נסו שוב.',
      calendar_permission: 'לא ניתנה הרשאה ליומן. התחברו שוב ואשרו גישה ליומן.',
      user_exists: 'כבר קיים משתמש עם הכתובת הזו.', invalid_user: 'יש להזין שם וכתובת דוא״ל תקינה.',
      protected_admin: 'מנהל זה מוגדר בשרת ולא ניתן לשנות אותו כאן.',
      already_decided: 'הבקשה כבר טופלה.', series_expired: 'כל המועדים שהתבקשו כבר עברו.',
      invalid_hours: 'שעת הסגירה חייבת להיות אחרי שעת הפתיחה.', default: 'משהו השתבש.'
    }
  },
  ru: {
    dir: 'ltr', locale: 'ru-RU', label: 'Русский', signIn: 'Войти через Google', signInHint: 'Доступ только по приглашению управляющего клиникой.',
    about: '{name} — приложение для бронирования кабинета в общей клинике. Участники бронируют и отменяют время, а управляющий может добавлять брони в Google Календарь клиники.',
    bookFor: 'Для кого', myself: 'Для себя', blockOption: 'Заблокировать (недоступно)', blocked: 'Недоступно', blockedDone: 'Заблокировано.', repeatPlain: 'Повторять',
    confirmBlock: 'Заблокировать {date} в {time} на {hours} ч?', confirmBlockSeries: 'Заблокировать {date} в {time}, повторов: {times}?',
    logout: 'Выйти', privacy: 'Политика конфиденциальности', terms: 'Условия использования', book: 'Бронь', mine: 'Мои брони', admin: 'Управление',
    date: 'Дата', duration: 'Длительность', hours: 'ч',
    taken: 'Занято', takenNone: 'Кабинет свободен весь день.', you: 'Вы', pending: 'Ожидает подтверждения',
    freeStarts: 'Свободное время начала', noSlots: 'На эту дату и длительность нет свободного времени.',
    repeat: 'Повторять (нужно подтверждение)', every1: 'Каждую неделю', every2: 'Раз в две недели', times: 'Количество повторов',
    confirmBook: 'Забронировать {date} в {time}, длительность {hours} ч?', confirmSeries: 'Отправить запрос: {date} в {time}, повторов: {times}?',
    noCancel: 'До начала меньше {n} ч, поэтому отменить будет нельзя.',
    booked: 'Забронировано.', requested: 'Запрос отправлен на подтверждение.', cancel: 'Отменить', cancelAll: 'Отменить серию',
    confirmCancel: 'Отменить эту бронь?', confirmCancelAll: 'Отменить все даты серии, которые ещё можно отменить?',
    cancelled: 'Отменено.', noBookings: 'Нет предстоящих броней.', recurring: 'Регулярная',
    cancelRule: 'Бронь можно отменить не позднее чем за {n} ч до начала.',
    requests: 'Запросы на регулярные брони', noRequests: 'Нет запросов.', approve: 'Подтвердить', reject: 'Отклонить',
    allBookings: 'Все предстоящие брони', users: 'Пользователи', addUser: 'Добавить пользователя', editUser: 'Изменить пользователя', name: 'Имя',
    email: 'Email аккаунта Google', phone: 'Телефон', telegram: 'ID чата в Telegram', isAdmin: 'Администратор', save: 'Сохранить',
    edit: 'Изменить', deactivate: 'Отключить', activate: 'Включить', inactive: 'Отключён', saved: 'Сохранено.',
    confirmDeactivate: 'Отключить пользователя {name}? Его брони останутся, пока вы их не отмените.',
    openHours: 'Часы работы', calendar: 'Google Календарь', connected: 'Подключён: {account}',
    notConnected: 'Не подключён. Брони сохраняются, но не добавляются в календарь.', connect: 'Подключить календарь',
    disconnect: 'Отключить календарь', noTelegram: 'Telegram не настроен.',
    days: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
    errors: {
      slot_taken: 'Это время уже занято.', too_late_to_cancel: 'Отменять уже поздно.',
      series_conflict: 'Эти даты недоступны:', too_far_ahead: 'Эта дата слишком далеко.',
      invalid_recurrence: 'Выберите от 2 до 26 повторов.',
      not_registered: 'Этот аккаунт Google не зарегистрирован. Попросите управляющего добавить вас.',
      google_not_configured: 'Вход через Google не настроен на сервере.', login_failed: 'Не удалось войти. Попробуйте ещё раз.',
      calendar_permission: 'Нет разрешения на календарь. Подключите снова и разрешите доступ.',
      user_exists: 'Пользователь с таким email уже есть.', invalid_user: 'Укажите имя и правильный email.',
      protected_admin: 'Этот администратор задан на сервере, изменить его здесь нельзя.',
      already_decided: 'Запрос уже обработан.', series_expired: 'Все запрошенные даты уже прошли.',
      invalid_hours: 'Время закрытия должно быть позже времени открытия.', default: 'Что-то пошло не так.'
    }
  }
};

const root = document.getElementById('root');
const appName = document.querySelector('meta[name=application-name]').content;
let lang = [stored('lang'), navigator.language.slice(0, 2)].find(code => Object.hasOwn(TEXT, code)) || 'en';
let me = null;
let tab = location.hash === '#admin' ? 'admin' : 'book';
let message = null;
let editing = null;
let renderCount = 0;
const form = { date: null, duration: 60, target: '', repeat: false, intervalWeeks: 1, occurrences: 8 };

function stored(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch { return null; }
}

const t = (key, values = {}) => Object.entries(values)
  .reduce((text, [k, v]) => text.replaceAll(`{${k}}`, v), TEXT[lang][key]);

// Builds DOM nodes; all user-provided strings are inserted as text, never as HTML.
function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value !== false && value != null) node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter(c => c != null && c !== false));
  return node;
}

async function api(path, method = 'GET', body) {
  const response = await fetch(path, {
    method,
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body || {})
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error), data, { status: response.status });
  return data;
}

const errorText = error => {
  const text = TEXT[lang].errors[error.error] || TEXT[lang].errors.default;
  return Array.isArray(error.details) ? `${text} ${error.details.map(formatDate).join(', ')}` : text;
};

const formatDate = date => new Date(`${date}T12:00:00Z`).toLocaleDateString(TEXT[lang].locale,
  { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' });

// Runs an action, shows the outcome and redraws.
async function act(action, success) {
  try {
    await action();
    message = success && { text: success };
  } catch (error) {
    message = { text: errorText(error), error: true };
  }
  render();
}

const banner = () => message && h('div', { class: message.error ? 'message error' : 'message', role: 'status' }, message.text);

const languagePicker = () => h('select', {
  'aria-label': 'Language / שפה / Язык',
  onchange: e => { lang = e.target.value; stored('lang', lang); message = null; render(); }
}, Object.entries(TEXT).map(([code, text]) => h('option', { value: code, selected: code === lang }, text.label)));

const logo = () => h('img', { class: 'logo', src: '/logo.svg', alt: '' });

async function render() {
  const current = ++renderCount;
  document.documentElement.lang = lang;
  document.documentElement.dir = t('dir');
  if (!me) return root.replaceChildren(loginView());

  let content;
  try {
    content = await ({ book: bookView, mine: mineView, admin: adminView })[tab]();
  } catch (error) {
    if (error.status === 401) { me = null; return render(); }
    content = h('div', { class: 'message error' }, errorText(error));
  }
  if (current !== renderCount) return; // a newer redraw has started

  const tabs = ['book', 'mine', ...(me.user.role === 'admin' ? ['admin'] : [])];
  root.replaceChildren(h('main', {},
    h('header', {},
      logo(),
      h('h1', {}, me.clinicName),
      h('span', { class: 'muted' }, me.user.name),
      languagePicker(),
      h('button', { onclick: async () => { await api('/api/logout', 'POST'); me = null; render(); } }, t('logout'))),
    h('nav', {}, tabs.map(name => h('button', {
      class: name === tab ? 'primary' : '',
      onclick: () => { tab = name; message = null; editing = null; render(); }
    }, t(name)))),
    banner(),
    [content].flat()));
}

function loginView() {
  return h('main', {},
    h('section', {},
      h('header', {}, logo(), h('h1', {}, appName), languagePicker()),
      h('p', {}, t('about', { name: appName })),
      banner(),
      h('p', {}, h('a', { class: 'button primary', href: '/auth/google' }, t('signIn'))),
      h('p', { class: 'muted' }, t('signInHint')),
      h('p', { class: 'muted' }, h('a', { href: '/privacy' }, t('privacy')), ' · ', h('a', { href: '/terms' }, t('terms')))));
}

async function bookView() {
  form.date ||= me.today;
  const { rules } = me;
  const isAdmin = me.user.role === 'admin';
  const people = isAdmin
    ? (await api('/api/admin/users')).filter(u => u.active && u.id !== me.user.id)
    : [];
  if (form.target !== 'block' && !people.some(u => u.id === form.target)) form.target = '';
  const block = form.target === 'block';
  const person = people.find(u => u.id === form.target);
  const who = block ? { block: true } : person ? { userId: person.id } : {};
  const query = block ? '&block=1' : person ? `&for=${person.id}` : '';
  const [schedule, available] = await Promise.all([
    api(`/api/schedule?date=${form.date}`),
    api(`/api/slots?date=${form.date}&duration=${form.duration}${query}`)
  ]);
  const durations = [];
  for (let d = rules.minDuration; d <= 8 * 60; d += rules.durationStep) durations.push(d);
  const update = (key, value) => { form[key] = value; message = null; render(); };

  const submit = time => {
    const request = { date: form.date, time, duration: form.duration, ...who };
    const values = { date: formatDate(form.date), time, hours: form.duration / 60, times: form.occurrences };
    if (form.repeat) {
      const question = block ? 'confirmBlockSeries' : 'confirmSeries';
      const name = person ? `\n${person.name}` : '';
      if (!confirm(t(question, values) + name)) return;
      return act(() => api('/api/series', 'POST',
        { ...request, intervalWeeks: form.intervalWeeks, occurrences: form.occurrences }),
      isAdmin ? t(block ? 'blockedDone' : 'booked') : t('requested'));
    }
    // Compared as wall-clock times; good enough for a warning (the server enforces the rule).
    const hoursAway = (new Date(`${form.date}T${time}`) - Date.now()) / 3_600_000;
    if (block) {
      if (!confirm(t('confirmBlock', values))) return;
      return act(() => api('/api/bookings', 'POST', request), t('blockedDone'));
    }
    const warning = !isAdmin && hoursAway < rules.cancelNoticeHours ? `\n${t('noCancel', { n: rules.cancelNoticeHours })}` : '';
    if (!confirm(t('confirmBook', values) + (person ? `\n${person.name}` : '') + warning)) return;
    return act(() => api('/api/bookings', 'POST', request), t('booked'));
  };

  return [
    h('section', {},
      isAdmin && h('label', {}, t('bookFor'), h('select', { onchange: e => update('target', e.target.value) },
        h('option', { value: '' }, t('myself')),
        people.map(u => h('option', { value: u.id, selected: u.id === form.target }, u.name)),
        h('option', { value: 'block', selected: block }, t('blockOption')))),
      h('label', {}, t('date'), h('input', {
        type: 'date', value: form.date, min: me.today, onchange: e => e.target.value && update('date', e.target.value)
      })),
      h('label', {}, t('duration'), h('select', { onchange: e => update('duration', Number(e.target.value)) },
        durations.map(d => h('option', { value: d, selected: d === form.duration }, `${d / 60} ${t('hours')}`)))),
      h('label', {}, h('input', { type: 'checkbox', checked: form.repeat, onchange: e => update('repeat', e.target.checked) }), t(isAdmin ? 'repeatPlain' : 'repeat')),
      form.repeat && h('label', {}, h('select', { onchange: e => update('intervalWeeks', Number(e.target.value)) },
        [1, 2].map(n => h('option', { value: n, selected: n === form.intervalWeeks }, t(`every${n}`))))),
      form.repeat && h('label', {}, t('times'), h('input', {
        type: 'number', min: 2, max: rules.maxOccurrences, value: form.occurrences,
        onchange: e => { form.occurrences = Number(e.target.value); }
      }))),
    h('section', {},
      h('h2', {}, t('freeStarts')),
      available.slots.length
        ? h('div', { class: 'slots' }, available.slots.map(time => h('button', { onclick: () => submit(time) }, time)))
        : h('p', { class: 'muted' }, t('noSlots'))),
    h('section', {},
      h('h2', {}, t('taken')),
      schedule.busy.length
        ? schedule.busy.map(b => h('div', { class: 'row' },
          h('span', { class: 'grow' }, h('bdi', {}, `${b.start}–${b.end}`), b.name ? ` · ${b.name}` : ''),
          b.mine && h('span', { class: 'tag mine' }, t('you')),
          b.blocked && h('span', { class: 'tag' }, t('blocked')),
          b.pending && h('span', { class: 'tag' }, t('pending'))))
        : h('p', { class: 'muted' }, t('takenNone')))
  ];
}

function bookingRow(b, showName) {
  return h('div', { class: 'row' },
    h('span', { class: 'grow' }, `${formatDate(b.date)} · `, h('bdi', {}, `${b.start}–${b.end}`), showName && !b.blocked ? ` · ${b.userName}` : ''),
    b.blocked && h('span', { class: 'tag' }, t('blocked')),
    b.seriesId && h('span', { class: 'tag mine' }, t('recurring')),
    b.status === 'pending' && h('span', { class: 'tag' }, t('pending')),
    b.canCancel && h('button', {
      class: 'danger',
      onclick: () => confirm(t('confirmCancel')) && act(() => api(`/api/bookings/${b.id}/cancel`, 'POST'), t('cancelled'))
    }, t('cancel')),
    b.canCancel && b.seriesId && h('button', {
      class: 'danger',
      onclick: () => confirm(t('confirmCancelAll')) && act(() => api(`/api/series/${b.seriesId}/cancel`, 'POST'), t('cancelled'))
    }, t('cancelAll')));
}

async function mineView() {
  const bookings = await api('/api/bookings');
  return h('section', {},
    h('p', { class: 'muted' }, t('cancelRule', { n: me.rules.cancelNoticeHours })),
    bookings.length ? bookings.map(b => bookingRow(b, false)) : h('p', {}, t('noBookings')));
}

async function adminView() {
  const [requests, bookings, users, hours, status] = await Promise.all([
    api('/api/admin/series'), api('/api/bookings?all=1'), api('/api/admin/users'),
    api('/api/admin/hours'), api('/api/admin/status')
  ]);

  const decide = (id, action) => act(() => api(`/api/series/${id}/${action}`, 'POST'), t('saved'));
  const requestList = h('section', {},
    h('h2', {}, t('requests')),
    requests.length ? requests.map(s => h('div', { class: 'row' },
      h('span', { class: 'grow' }, `${s.user_name} · ${formatDate(s.start_date)} `, h('bdi', {}, s.start_time),
        ` · ${s.duration / 60} ${t('hours')} · ${t(`every${s.interval_weeks}`)} × ${s.occurrences}`),
      h('button', { class: 'primary', onclick: () => decide(s.id, 'approve') }, t('approve')),
      h('button', { class: 'danger', onclick: () => decide(s.id, 'reject') }, t('reject'))))
      : h('p', { class: 'muted' }, t('noRequests')));

  const userForm = h('form', {
    onsubmit: e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target));
      data.role = data.admin ? 'admin' : 'renter';
      const id = editing?.id;
      act(async () => {
        await api(id ? `/api/admin/users/${id}` : '/api/admin/users', id ? 'PUT' : 'POST', data);
        editing = null;
      }, t('saved'));
    }
  },
    h('h2', {}, editing ? t('editUser') : t('addUser')),
    h('label', {}, t('name'), h('input', { name: 'name', required: true, value: editing?.name })),
    h('label', {}, t('email'), h('input', { name: 'email', type: 'email', required: true, value: editing?.email, readonly: Boolean(editing) })),
    h('label', {}, t('phone'), h('input', { name: 'phone', type: 'tel', value: editing?.phone })),
    h('label', {}, t('telegram'), h('input', { name: 'telegramChatId', inputmode: 'numeric', value: editing?.telegramChatId })),
    h('label', {}, h('input', { name: 'admin', type: 'checkbox', checked: editing?.role === 'admin' }), t('isAdmin')),
    h('button', { class: 'primary' }, t('save')));

  const userList = h('section', {},
    h('h2', {}, t('users')),
    users.map(u => h('div', { class: 'row' },
      h('span', { class: 'grow' }, u.name, h('div', { class: 'muted' }, u.email)),
      u.role === 'admin' && h('span', { class: 'tag mine' }, t('isAdmin')),
      !u.active && h('span', { class: 'tag' }, t('inactive')),
      h('button', { onclick: () => { editing = u; message = null; render(); } }, t('edit')),
      u.id !== me.user.id && h('button', {
        onclick: () => (!u.active || confirm(t('confirmDeactivate', { name: u.name }))) &&
          act(() => api(`/api/admin/users/${u.id}`, 'PUT', { active: !u.active }), t('saved'))
      }, t(u.active ? 'deactivate' : 'activate')))),
    userForm);

  const hoursForm = h('section', {},
    h('h2', {}, t('openHours')),
    h('form', {
      onsubmit: e => {
        e.preventDefault();
        const f = e.target.elements;
        const value = hours.map((_, i) => f[`open${i}`].checked
          ? { start: f[`start${i}`].value, end: f[`end${i}`].value } : null);
        act(() => api('/api/admin/hours', 'PUT', { hours: value }), t('saved'));
      }
    },
      hours.map((day, i) => h('div', { class: 'hours' },
        h('label', {}, h('input', { type: 'checkbox', name: `open${i}`, checked: Boolean(day) }), TEXT[lang].days[i]),
        h('input', { type: 'time', name: `start${i}`, value: day?.start || '08:00' }),
        h('input', { type: 'time', name: `end${i}`, value: day?.end || '21:00' }))),
      h('button', { class: 'primary' }, t('save'))));

  const connections = h('section', {},
    h('h2', {}, t('calendar')),
    h('p', {}, status.calendarConnected ? t('connected', { account: status.calendarAccount }) : t('notConnected')),
    h('a', { class: 'button primary', href: '/auth/google/calendar' }, t('connect')),
    status.calendarConnected && h('button', {
      onclick: () => act(() => api('/api/admin/calendar/disconnect', 'POST'), t('saved'))
    }, t('disconnect')),
    !status.channels.includes('telegram') && h('p', { class: 'message error' }, t('noTelegram')));

  return [
    requestList,
    h('section', {}, h('h2', {}, t('allBookings')),
      bookings.length ? bookings.map(b => bookingRow(b, true)) : h('p', { class: 'muted' }, t('noBookings'))),
    userList,
    hoursForm,
    connections
  ];
}

(async () => {
  const error = new URLSearchParams(location.search).get('error');
  if (error) message = { text: errorText({ error }), error: true };
  history.replaceState(null, '', location.pathname);
  try {
    me = await api('/api/me');
  } catch (e) {
    if (e.status !== 401) message = { text: errorText(e), error: true };
  }
  render();
})();
