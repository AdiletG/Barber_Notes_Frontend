# BarberNotesFront

Фронтенд проекта «Barber Notes»: запись клиентов к барберу и кабинеты персонала.
Angular 22 (без zone.js), TypeScript 6, Angular Material, тесты на Vitest.
Бэкенд (Spring Boot) лежит в отдельном репозитории `AdiletG/Barber_Notes`.

## Что нужно

- Node.js (актуальная LTS, проверено на Node 24) и npm.
- Запущенный бэкенд на `http://localhost:8101` (нужен для работы приложения и для `npm run api:fetch`).

## Первый запуск

```bash
npm install
ng serve
```

Приложение откроется на `http://localhost:4200/` и перезагружается при изменении файлов.

## Команды

| Что сделать | Команда |
|---|---|
| Запустить в разработке | `ng serve` |
| Собрать проект | `ng build` (результат в `dist/`) |
| Запустить тесты | `npm test` (Vitest, режим наблюдения; выход по `q`) |
| Проверить линтером | `npm run lint` |
| Проверить форматирование | `npx prettier --check .` |
| Исправить форматирование | `npx prettier --write <файл>` |

## Типы данных из Swagger

Типы ответов и запросов бэкенда не пишутся вручную: они генерируются из его
описания API (`/v3/api-docs`) инструментом `openapi-typescript`.

| Команда | Что делает |
|---|---|
| `npm run api:fetch` | Скачивает описание API с `http://localhost:8101/v3/api-docs` в `openapi/openapi.json`. Если бэкенд не запущен, сообщает об этом и не трогает старый файл. |
| `npm run api:gen` | Создаёт типы `src/app/core/api/generated/api-types.ts` из `openapi/openapi.json`. Бэкенд не нужен. |
| `npm run api:sync` | `api:fetch`, затем `api:gen`. |

### Когда бэкенд поменял Response или Request

1. Запусти бэкенд.
2. Выполни `npm run api:sync`.
3. Выполни `npm test`. Именно тесты, а не только `ng build`: в рабочем коде поля моделей
   читаются не везде, поэтому сборка может пройти, а тесты покажут, что поле переименовано
   или исчезло.
4. Исправь места, где подсветились ошибки типов.
5. Закоммить разницу в `openapi/openapi.json` и `api-types.ts` вместе с правками.

### Что важно знать

- Файлы `src/app/core/api/generated/api-types.ts` и `openapi/openapi.json` руками не правятся.
  Они исключены из prettier, а сгенерированный файл ещё и из eslint.
- Модели в `src/app/core/models` — это псевдонимы на сгенерированные схемы под прежними
  именами (`Barber`, `Branch`, `CatalogService`, `Appointment` и другие). Вручную описаны
  только `PageResponse<T>`, `AppError` (в Swagger их нет) и `UserRole` (роль `CUSTOMER`
  приходит из токена, а не из Swagger).
- Поле `T | null` в типе означает, что сервер присылает ключ всегда, но значение может быть
  `null`. Такое поле нужно проверять на `null`, а не приводить тип принудительно.
- Блок `overrides` в `package.json` нужен, потому что `openapi-typescript` заявляет поддержку
  только TypeScript 5, а в проекте TypeScript 6. Проверено, что генерация работает. Не удаляй
  блок: без него `npm install` упадёт с ошибкой `ERESOLVE`.
- Эта защита работает только на этапе сборки и тестов. Если сервер вернёт данные, не
  совпадающие со Swagger, фронт этого заранее не увидит.

## Полезные ссылки

- [Angular CLI: обзор и команды](https://angular.dev/tools/cli)
- [Vitest](https://vitest.dev/)
- [openapi-typescript](https://openapi-ts.dev/)
