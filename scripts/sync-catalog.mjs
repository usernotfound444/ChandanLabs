import { writeFile } from 'node:fs/promises';
import { discover, validateCatalog } from '../catalog.mjs';

const output=process.argv[2]??'catalog.json';
try {
  const catalog=validateCatalog(await discover());
  await writeFile(output,JSON.stringify(catalog,null,2)+'\n',{encoding:'utf8'});
  console.log('Validated '+catalog.projects.length+' projects at '+catalog.checkedAt);
} catch(error) {
  console.error('Catalog sync failed; previous published cache remains unchanged:',error.message);
  process.exitCode=1;
}
