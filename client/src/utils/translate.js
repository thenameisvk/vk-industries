/* One place for the language list + Google Translate helpers (free website
   translator, nothing is stored on our servers). Used by both headers and the
   Appearance panel. English is the default. */
const RAW = `en|English|English
af|Afrikaans|Afrikaans
sq|Albanian|Shqip
am|Amharic|አማርኛ
ar|Arabic|العربية
hy|Armenian|Հայերեն
as|Assamese|অসমীয়া
ay|Aymara|Aymar aru
az|Azerbaijani|Azərbaycanca
bm|Bambara|Bamanankan
eu|Basque|Euskara
be|Belarusian|Беларуская
bn|Bengali|বাংলা
bho|Bhojpuri|भोजपुरी
bs|Bosnian|Bosanski
bg|Bulgarian|Български
ca|Catalan|Català
ceb|Cebuano|Cebuano
zh-CN|Chinese (Simplified)|简体中文
zh-TW|Chinese (Traditional)|繁體中文
co|Corsican|Corsu
hr|Croatian|Hrvatski
cs|Czech|Čeština
da|Danish|Dansk
dv|Dhivehi|ދިވެހި
doi|Dogri|डोगरी
nl|Dutch|Nederlands
eo|Esperanto|Esperanto
et|Estonian|Eesti
ee|Ewe|Eʋegbe
fil|Filipino|Filipino
fi|Finnish|Suomi
fr|French|Français
fy|Frisian|Frysk
gl|Galician|Galego
ka|Georgian|ქართული
de|German|Deutsch
el|Greek|Ελληνικά
gn|Guarani|Avañe'ẽ
gu|Gujarati|ગુજરાતી
ht|Haitian Creole|Kreyòl ayisyen
ha|Hausa|Hausa
haw|Hawaiian|ʻŌlelo Hawaiʻi
iw|Hebrew|עברית
hi|Hindi|हिन्दी
hmn|Hmong|Hmoob
hu|Hungarian|Magyar
is|Icelandic|Íslenska
ig|Igbo|Igbo
ilo|Ilocano|Ilokano
id|Indonesian|Bahasa Indonesia
ga|Irish|Gaeilge
it|Italian|Italiano
ja|Japanese|日本語
jw|Javanese|Basa Jawa
kn|Kannada|ಕನ್ನಡ
kk|Kazakh|Қазақша
km|Khmer|ខ្មែរ
rw|Kinyarwanda|Kinyarwanda
gom|Konkani|कोंकणी
ko|Korean|한국어
kri|Krio|Krio
ku|Kurdish (Kurmanji)|Kurdî
ckb|Kurdish (Sorani)|کوردی
ky|Kyrgyz|Кыргызча
lo|Lao|ລາວ
la|Latin|Latina
lv|Latvian|Latviešu
ln|Lingala|Lingála
lt|Lithuanian|Lietuvių
lg|Luganda|Luganda
lb|Luxembourgish|Lëtzebuergesch
mk|Macedonian|Македонски
mai|Maithili|मैथिली
mg|Malagasy|Malagasy
ms|Malay|Bahasa Melayu
ml|Malayalam|മലയാളം
mt|Maltese|Malti
mi|Maori|Te Reo Māori
mr|Marathi|मराठी
mni-Mtei|Meiteilon (Manipuri)|ꯃꯦꯃꯇꯦꯏꯂꯣꯟ
lus|Mizo|Mizo ṭawng
mn|Mongolian|Монгол
my|Myanmar (Burmese)|မြန်မာ
ne|Nepali|नेपाली
no|Norwegian|Norsk
ny|Nyanja (Chichewa)|Chichewa
or|Odia|ଓଡ଼ିଆ
om|Oromo|Afaan Oromoo
ps|Pashto|پښتو
fa|Persian|فارسی
pl|Polish|Polski
pt|Portuguese|Português
pa|Punjabi|ਪੰਜਾਬੀ
qu|Quechua|Runasimi
ro|Romanian|Română
ru|Russian|Русский
sm|Samoan|Gagana Samoa
sa|Sanskrit|संस्कृतम्
gd|Scots Gaelic|Gàidhlig
nso|Sepedi|Sepedi
sr|Serbian|Српски
st|Sesotho|Sesotho
sn|Shona|chiShona
sd|Sindhi|سنڌي
si|Sinhala|සිංහල
sk|Slovak|Slovenčina
sl|Slovenian|Slovenščina
so|Somali|Soomaali
es|Spanish|Español
su|Sundanese|Basa Sunda
sw|Swahili|Kiswahili
sv|Swedish|Svenska
tl|Tagalog|Tagalog
tg|Tajik|Тоҷикӣ
ta|Tamil|தமிழ்
tt|Tatar|Татарча
te|Telugu|తెలుగు
th|Thai|ไทย
ti|Tigrinya|ትግርኛ
ts|Tsonga|Xitsonga
tr|Turkish|Türkçe
tk|Turkmen|Türkmen
ak|Twi (Akan)|Twi
uk|Ukrainian|Українська
ur|Urdu|اردو
ug|Uyghur|ئۇيغۇرچە
uz|Uzbek|Oʻzbekcha
vi|Vietnamese|Tiếng Việt
cy|Welsh|Cymraeg
xh|Xhosa|isiXhosa
yi|Yiddish|ייִדיש
yo|Yoruba|Yorùbá
zu|Zulu|isiZulu`;

export const LANGUAGES = RAW.split('\n').map((l) => { const [code, name, native] = l.split('|'); return { code, name, native }; });
export const LANG_CODES = LANGUAGES.map((l) => l.code).join(',');

export function getLanguage() {
  const m = document.cookie.match(/googtrans=\/[a-z-A-Z]+\/([a-zA-Z-]+)/);
  return m?.[1] || 'en';
}

export function clearTranslateCookie() {
  const host = window.location.hostname;
  const expired = 'expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/';
  document.cookie = `googtrans=; ${expired}`;
  document.cookie = `googtrans=; ${expired}; domain=${host}`;
  document.cookie = `googtrans=; ${expired}; domain=.${host}`;
}

/** Google Translate rewrites text nodes, which makes React throw on the next
 *  re-render. This standard workaround is applied once for the whole app. */
export function patchDomForTranslate() {
  if (typeof Node === 'undefined' || Node.prototype.__pbPatched) return;
  const { removeChild, insertBefore } = Node.prototype;
  Node.prototype.removeChild = function patchedRemove(child) {
    if (child.parentNode !== this) return child;
    return removeChild.call(this, child);
  };
  Node.prototype.insertBefore = function patchedInsert(newNode, ref) {
    if (ref && ref.parentNode !== this) return newNode;
    return insertBefore.call(this, newNode, ref);
  };
  Node.prototype.__pbPatched = true;
}

/** loads the translator (also on pages that have no header, like sign-in) */
export function loadTranslate() {
  patchDomForTranslate();
  if (!document.getElementById('google_translate_element')) {
    const d = document.createElement('div');
    d.id = 'google_translate_element';
    d.style.display = 'none';
    document.body.appendChild(d);
  }
  if (!window.googleTranslateElementInit) {
    window.googleTranslateElementInit = () => {
      if (!window.google?.translate?.TranslateElement) return;
      // eslint-disable-next-line no-new
      new window.google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: LANG_CODES, autoDisplay: false }, 'google_translate_element');
    };
  }
  if (!document.getElementById('google-translate-script') && getLanguage() !== 'en') {
    const s = document.createElement('script');
    s.id = 'google-translate-script';
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    s.async = true;
    document.body.appendChild(s);
  }
}

/** switch language: sets the translator cookie, then reloads once so every page picks it up */
export function setLanguage(code) {
  clearTranslateCookie();
  if (code !== 'en') {
    document.cookie = `googtrans=/en/${code}; path=/`;
    document.cookie = `googtrans=/en/${code}; path=/; domain=${window.location.hostname}`;
  }
  window.setTimeout(() => window.location.reload(), 150);
}
