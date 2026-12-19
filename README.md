# STARMED — сайт клиники и CRM

Frontend-проект STARMED объединяет публичный сайт частной ЛОР-клиники и рабочий MVP CRM-системы. Интерфейс CRM разработан на основе [Figma-референса CRM Dashboard](https://www.figma.com/design/xB4he7U3SoFSNjwrPCl8uJ/CRM-Dashboard--Community-?node-id=0-1).

## Разделы

- `/` — публичный сайт клиники с онлайн-записью через API.
- `/crm` — CRM; адрес автоматически переводит на дашборд.
- `/crm/dashboard` — главная панель с KPI, графиками и ближайшими записями.
- `/crm/requests` — заявки пациентов, поиск, фильтры и CRUD.
- `/crm/patients` — карточки пациентов и архив.
- `/crm/api-clients` — клиенты из Node.js + Express REST API.
- `/crm/schedule` — расписание, статусы записей и контроль пересечений.
- `/crm/tasks` — командные задачи в формате Kanban.
- `/crm/reports` — показатели по выбранному периоду.
- `/crm/settings` — пользователи, услуги и локальные настройки.

## Что уже работает

- адаптивный интерфейс для desktop, laptop, tablet и mobile;
- навигация через React Router;
- создание и редактирование заявок, пациентов, записей и задач;
- безопасное архивирование пациентов без потери связанных данных;
- удаление демонстрационных заявок, записей и задач с подтверждением;
- поиск, фильтры, пагинация и изменение статусов;
- проверка пересечений при записи к врачу;
- интерактивные графики и отчёты за 7, 30 и 90 дней;
- мобильное боковое меню и глобальный поиск;
- загрузка и сохранение заявок, пациентов, записей, задач и активности услуг в MongoDB.
- загрузка, создание, переименование и удаление простых клиентов через REST API.

Сайт и CRM используют общий Express API. Форма создаёт заявку, карточку пациента и запись на приём с ожиданием подтверждения. Раздел «Клиенты API» хранит прежний список отдельно от пациентов. Справочник сотрудников пока демонстрационный, используется единый ключ доступа. Работайте с тестовыми данными до настройки индивидуальных учётных записей и прав.

## Технологии

- React 19
- TypeScript
- Vite 6
- React Router
- Lucide React
- CSS и Tailwind CSS
- Vercel для размещения Frontend
- Node.js и Express для REST API с MongoDB Atlas

## Структура CRM

```text
src/crm/
├── api/              # Запросы Frontend к REST API
├── components/       # Sidebar, Layout и переиспользуемые UI-компоненты
├── pages/            # Страницы Dashboard, Requests, Patients и другие
├── CrmApp.tsx        # Маршруты CRM
├── CrmStore.tsx      # Загрузка и сохранение через API
├── mockData.ts       # Вымышленные тестовые данные
├── types.ts          # TypeScript-типы сущностей
└── crm.css           # Стили и адаптивность CRM
```

## Локальный запуск

Требуется Node.js 20 или новее.

Сначала настройте backend/.env по [инструкции](backend/README.md), затем запустите Backend в первом окне PowerShell.

```powershell
cd "C:\Users\localadmin\Desktop\Адильхан\11.VibeCoding\STARMED\backend"
npm.cmd install
npm.cmd run dev
```

Не закрывая первое окно, откройте второе окно PowerShell и запустите Frontend:

```powershell
cd "C:\Users\localadmin\Desktop\Адильхан\11.VibeCoding\STARMED"
npm.cmd install
npm.cmd run dev
```

После запуска откройте:

- сайт: `http://127.0.0.1:5173/`
- CRM: `http://127.0.0.1:5173/crm`
- клиенты из Backend: `http://127.0.0.1:5173/crm/api-clients`

Vite перенаправляет запросы `/api` с порта `5173` на Backend `http://127.0.0.1:3000`. Поэтому во время локальной разработки отдельная настройка CORS не требуется.

## Проверка проекта

```bash
npm run typecheck
npm run build
npm run preview
```

`npm run typecheck` проверяет TypeScript, а `npm run build` создаёт production-сборку в папке `dist`.

## Развёртывание

Vercel собирает Frontend и Backend по vercel.json. Функция api/index.js обслуживает /api/* на том же домене. Секреты задаются в настройках сервера, см. [Backend](backend/README.md).

Для GitHub Pages запустите `node scripts/build-pages.mjs` и опубликуйте только содержимое dist/pages в gh-pages. Публичный адрес API в скрипте можно переопределить через VITE_API_URL. Не добавляйте секреты в переменные VITE_*.

## Документация

Подробное техническое задание MVP находится в файле [STARMED_CRM_Техническое_задание_MVP.docx](Документы/STARMED_CRM_Техническое_задание_MVP.docx).

## Следующий этап

Индивидуальные учётные записи, разграничение доступа, аудит, уведомления и проверка резервного восстановления до начала работы с реальными данными.
