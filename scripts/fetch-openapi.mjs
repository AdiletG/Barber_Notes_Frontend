
import { mkdir, writeFile } from 'node:fs/promises';

const OPENAPI_URL = 'http://localhost:8101/v3/api-docs';
const OUTPUT_PATH = 'openapi/openapi.json';

async function main() {
  let openApi;

  try {
    const response = await fetch(OPENAPI_URL);

    if (response.status !== 200) {
      throw new Error('Unexpected HTTP status');
    }

    openApi = await response.json();
  } catch {
    console.error(
      'Не удалось получить OpenAPI: бэкенд не запущен или вернул не JSON.'
    );
    process.exitCode = 1;
    return;
  }

  try {
    await mkdir('openapi', { recursive: true });

    const content = JSON.stringify(openApi, null, 2) + '\n';

    await writeFile(OUTPUT_PATH, content, 'utf8');

    console.log(`OpenAPI успешно сохранён: ${OUTPUT_PATH}`);
  } catch (error) {
    console.error('Ошибка записи OpenAPI:', error.message);
    process.exitCode = 1;
  }
}

await main();
