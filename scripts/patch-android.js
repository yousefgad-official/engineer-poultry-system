/* يضبط اسم التطبيق العربي على أندرويد بعد إنشاء منصة Capacitor */
const fs = require('fs');

const file = 'android/app/src/main/res/values/strings.xml';
if (!fs.existsSync(file)) {
  console.error('strings.xml not found at ' + file);
  process.exit(1);
}

let s = fs.readFileSync(file, 'utf8');
const name = 'المهندس للإنتاج الداجني';
s = s.replace(/<string name="app_name">.*?<\/string>/, '<string name="app_name">' + name + '</string>');
s = s.replace(/<string name="title_activity_main">.*?<\/string>/, '<string name="title_activity_main">' + name + '</string>');
fs.writeFileSync(file, s);
console.log(s);
