// English / Hindi for the app's own words. Plan content (dishes, exercises) stays as written.
import { useSyncExternalStore } from 'react'

export type Lang = 'en' | 'hi'
const KEY = 'wlt-lang'
let lang: Lang = (() => { try { return localStorage.getItem(KEY) === 'hi' ? 'hi' : 'en' } catch { return 'en' } })()
const ls = new Set<() => void>()
export const getLang = () => lang
export function setLang(l: Lang) { lang = l; try { localStorage.setItem(KEY, l) } catch { /* private mode */ } document.documentElement.lang = l; ls.forEach(f => f()) }
export const useLang = () => useSyncExternalStore(f => { ls.add(f); return () => ls.delete(f) }, getLang)

const HI: Record<string, string> = {
  // navigation
  Home: 'होम', Steps: 'कदम', Meals: 'खाना', Workouts: 'व्यायाम', Progress: 'प्रगति', Settings: 'सेटिंग्स', 'Sign out': 'साइन आउट',
  'Your profiles': 'आपकी प्रोफ़ाइल', Everyone: 'सभी', 'Add profile': 'प्रोफ़ाइल जोड़ें', 'Choose a profile': 'प्रोफ़ाइल चुनें', Choose: 'चुनें',
  'Pick whose progress to open, or add a profile.': 'किसकी प्रगति देखनी है चुनें, या नई प्रोफ़ाइल जोड़ें।', '(you)': '(आप)', 'Not started yet': 'अभी शुरू नहीं किया',
  // home
  'Good morning': 'सुप्रभात', 'Good afternoon': 'नमस्ते', 'Good evening': 'शुभ संध्या', Now: 'अभी', Lost: 'घटा', 'To go': 'बाकी', Today: 'आज',
  'Weigh-in': 'वज़न', 'Log weigh-in': 'वज़न दर्ज करें', 'Due today': 'आज बाकी है', 'Week {n} done ✓': 'सप्ताह {n} पूरा ✓', 'Week {n} is due': 'सप्ताह {n} बाकी है',
  'Next: {d}': 'अगला: {d}', '{kg} kg logged': '{kg} किग्रा दर्ज', of: 'में से', Log: 'दर्ज करें', "Today's meals": 'आज का खाना', 'See exercises': 'व्यायाम देखें',
  Workout: 'व्यायाम', Gym: 'जिम', 'No gym': 'बिना जिम', 'Log now': 'अभी दर्ज करें', 'swipe or tap to switch': 'बदलने के लिए स्वाइप या टैप करें',
  'Today is weigh-in day for {name}.': '{name} के लिए आज वज़न का दिन है।', 'Week {n} weigh-in is waiting.': 'सप्ताह {n} का वज़न बाकी है।', 'Weigh before breakfast.': 'नाश्ते से पहले वज़न करें।',
  'Log a weigh-in': 'वज़न दर्ज करें', 'Planned vs actual weight': 'योजना बनाम असली वज़न', 'Weekly log': 'साप्ताहिक रिकॉर्ड',
  'Goal reached!': 'लक्ष्य पूरा!', 'At this pace you\'ll reach {kg} kg by {d}': 'इस गति से आप {d} तक {kg} किग्रा पहुँचेंगे', 'plan says {d}': 'योजना: {d}',
  'on plan': 'योजना के अनुसार', '{kg} kg ahead': '{kg} किग्रा आगे', '{kg} kg behind plan': 'योजना से {kg} किग्रा पीछे', '{kg} kg above plan': 'योजना से {kg} किग्रा ऊपर',
  'Standard pace': 'सामान्य गति', 'Gentle pace': 'धीमी गति', 'Stricter pace': 'सख़्त गति', 'kcal/day': 'कैलोरी/दिन',
  // quick log
  'Quick log': 'जल्दी दर्ज करें', Weight: 'वज़न', Water: 'पानी', Sleep: 'नींद', 'Save week {n}': 'सप्ताह {n} सहेजें', 'Update week {n}': 'सप्ताह {n} बदलें',
  'Save steps': 'कदम सहेजें', 'Save sleep': 'नींद सहेजें', '+1 glass': '+1 गिलास', hours: 'घंटे', steps: 'कदम', glasses: 'गिलास',
  // settings
  Look: 'रूप', Colour: 'रंग', Avatar: 'अवतार', Appearance: 'दिखावट', 'Follow phone': 'फ़ोन के अनुसार', Light: 'लाइट', Dark: 'डार्क', Language: 'भाषा',
  'Profile details': 'प्रोफ़ाइल विवरण', Reminders: 'रिमाइंडर', 'Who can see this profile': 'यह प्रोफ़ाइल कौन देख सकता है', 'Reset or remove': 'रीसेट या हटाएँ', Account: 'खाता',
  'Save changes': 'बदलाव सहेजें', Save: 'सहेजें', Cancel: 'रद्द करें', 'Change PIN': 'पिन बदलें', 'Current PIN': 'मौजूदा पिन', 'New PIN': 'नया पिन', 'Confirm new PIN': 'नया पिन दोबारा',
  // progress
  'This week': 'इस सप्ताह', Badges: 'बैज', 'Before and now': 'पहले और अब', 'Progress photos': 'प्रगति फ़ोटो', 'Add photo': 'फ़ोटो जोड़ें', Share: 'शेयर करें',
  // auth
  'Sign in': 'साइन इन', 'Sign up': 'साइन अप', 'Welcome back': 'फिर से स्वागत है', 'Create your account': 'अपना खाता बनाएँ', 'First name': 'पहला नाम', 'Last name': 'उपनाम',
  'Mobile number': 'मोबाइल नंबर', PIN: 'पिन', 'Create a 6-digit PIN': '6 अंकों का पिन बनाएँ', 'Confirm PIN': 'पिन दोबारा', 'Family code': 'फ़ैमिली कोड', 'Create account': 'खाता बनाएँ',
  'Sign in with your mobile number and 6-digit PIN.': 'अपने मोबाइल नंबर और 6 अंकों के पिन से साइन इन करें।', 'Your mobile number and a 6-digit PIN will be your login.': 'आपका मोबाइल नंबर और 6 अंकों का पिन आपका लॉगिन होगा।',
  'One weekly weigh-in at a time.': 'हर हफ़्ते एक बार वज़न, एक कदम आगे।',
  'Track weight against a plan that fits your pace, log daily steps, and follow meal and workout plans made for Indian kitchens.': 'अपनी गति की योजना के साथ वज़न ट्रैक करें, रोज़ के कदम दर्ज करें, और भारतीय रसोई के लिए बने खाने और व्यायाम की योजना अपनाएँ।',
  'New here?': 'नए हैं?', 'Create an account': 'खाता बनाएँ', 'Already have an account?': 'पहले से खाता है?', 'Please wait…': 'कृपया रुकें…',
  'Weekly targets & goal date': 'साप्ताहिक लक्ष्य और तारीख', 'Daily steps with streaks': 'रोज़ के कदम और लगातार दिन', 'Veg / non-veg meal plans': 'शाकाहारी / मांसाहारी खाना', 'Private: your profiles, your PIN': 'निजी: आपकी प्रोफ़ाइल, आपका पिन',
}

/** Translate an English UI string; {name}-style placeholders are filled from vars. */
export function t(en: string, vars?: Record<string, string | number>) {
  let s = lang === 'hi' ? HI[en] ?? en : en
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}
