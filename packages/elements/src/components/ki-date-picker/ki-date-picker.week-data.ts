import {
  subdivisionRanges,
  subdivisionTerritories,
  validRegions,
} from './ki-date-picker.region-data.js';

// Week starts, territory aliases, likely subtags and formatting locales from CLDR 49.0.0.
// https://github.com/unicode-org/cldr-json/tree/49.0.0/cldr-json/cldr-core
const sundayRegions = /*#__PURE__*/ (
  '016 028 044 050 064 072 076 084 104 116 124 158 170 212 214 222 230 231 316 320 340 344 352 356 ' +
  '360 376 388 392 404 410 418 446 470 484 508 524 558 581 584 586 591 600 604 608 620 630 682 702 ' +
  '710 716 720 764 780 840 850 862 882 886 887 ag as bd br bs bt bu bw bz ca co dm do et gt gu hk hn ' +
  'id il in is jm jp jt ke kh kr la mh mi mm mo mt mx mz ni np nt pa pe ph pk pr pt pu py pz rh sa ' +
  'sg sv th tt tw um us ve vi wk ws yd ye za zw'
).split(' ');
const saturdayRegions = /*#__PURE__*/ (
  '004 012 048 262 364 368 400 414 434 512 634 729 736 760 818 af bh dj dz eg iq ir jo kw ly om qa ' +
  'sd sy'
).split(' ');

// Only outcomes different from the parent language or world default are needed
// for locales with CLDR date formatting data. The host can maximize other
// locales when it provides Intl.Locale but lacks its week-info API.
const likelyWeekdayGroups = [
  [
    0,
    'af am as bal bgc bho bn brx ccp ceb chr csw dav doi dz ebu en fil gu guz haw he hi id is ja jv ' +
      'kam kek kgp ki kln km kn ko kok ks kxv lkt lo luo luy mai mas mer mgh ml mni mr mt my nd ne nso ' +
      'om or pa pt qu quc raj sa saq sat sd seh shn sn st su suz ta te tg-arab th ti tn und ur vmw xh ' +
      'xnr yrl yue zh-bopo zh-hanb zh-hant zu',
  ],
  [
    1,
    'en-shaw und-adlm und-aghb und-armn und-bamu und-bass und-brai und-cari und-cham und-chrs und-cpmn ' +
      'und-cprt und-cyrl und-dupl und-elba und-gara und-geor und-glag und-goth und-grek und-hani ' +
      'und-hans und-hluw und-hung und-ital und-jurc und-kits und-lina und-linb und-lisu und-lyci ' +
      'und-lydi und-mani und-marc und-medf und-mend und-mong und-nkoo und-ogam und-orkh und-osma ' +
      'und-ougr und-perm und-phag und-phlp und-phnx und-plrd und-runr und-seal und-shaw und-sidt ' +
      'und-sinh und-sogd und-sogo und-soyo und-tale und-talu und-tang und-tavt und-tayo und-tfng ' +
      'und-tibt und-todr und-vaii und-vith und-yezi und-yiii und-zanb yue-hans',
  ],
  [5, 'dv und-diak und-thaa'],
  [
    6,
    'ar az-arab ckb cop fa kab ku-arab lrc mzn ps syr und-arab und-armi und-avst und-berf und-copt ' +
      'und-egyp und-elym und-hatr und-mand und-merc und-mero und-nbat und-palm und-pcun und-phli ' +
      'und-prti und-syrc und-ugar und-xpeo und-xsux uz-arab',
  ],
] as const;

let likelyWeekdays: Map<string, number> | undefined;
function likelyWeekday(primary: string, script?: string): number {
  if (!likelyWeekdays) {
    likelyWeekdays = new Map();
    for (const [day, tags] of likelyWeekdayGroups) {
      for (const tag of tags.split(' ')) likelyWeekdays.set(tag, day);
    }
  }
  return (
    likelyWeekdays.get(script ? `${primary}-${script}` : primary) ??
    likelyWeekdays.get(primary) ??
    1
  );
}
const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const baseTag = /^([a-z]{2,8})(?:-[a-z]{3}){0,3}(?:-([a-z]{4}))?(?:-([a-z]{2}|\d{3}))?(?=-|$)/u;

function regionWeekday(region: string): number {
  if (sundayRegions.includes(region)) return 0;
  if (saturdayRegions.includes(region)) return 6;
  return region === 'mv' || region === '462' ? 5 : 1;
}

function canonicalTag(tag: string): string {
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? tag;
  } catch {
    // Older engines may reject deprecated spellings that the CLDR tables recognize.
    return tag;
  }
}

function overrideTerritory(value: string): string | undefined {
  const [, region, subdivision] = /^([a-z]{2}|\d{3})([a-z0-9]+)$/u.exec(value) ?? [];
  if (!region || !subdivision) return undefined;
  if (subdivision === 'zzzz') return validRegions.split(' ').includes(region) ? region : undefined;
  const alias = subdivisionTerritories[value];
  if (alias) return alias;
  const ranges = subdivisionRanges[region]?.split(' ') ?? [];
  for (const range of ranges) {
    const [start = '', last] = range.split('~');
    if (
      subdivision === start ||
      (last &&
        subdivision.slice(0, -1) === start.slice(0, -1) &&
        subdivision >= start &&
        subdivision <= start.slice(0, -1) + last)
    ) {
      return region;
    }
  }
  return undefined;
}

function weekStartFromTag(source: string, language?: { maximize?(): Intl.Locale }): number {
  const tag = canonicalTag(source).toLowerCase().split('-x-')[0] ?? '';
  const unicode = /-u((?:-[a-z0-9]{2,8})+)/u.exec(tag)?.[1] ?? '';
  const keywords = new Map<string, string>();
  for (const [, key = '', type = ''] of unicode.matchAll(/-([a-z0-9]{2})((?:-[a-z0-9]{3,8})*)/gu)) {
    if (!keywords.has(key)) keywords.set(key, type.slice(1));
  }
  const firstDay = weekdays.indexOf(keywords.get('fw') ?? '');
  if (firstDay !== -1) return firstDay;

  const regionOverride = overrideTerritory(keywords.get('rg') ?? '');
  if (regionOverride) return regionWeekday(regionOverride);
  if (keywords.get('ca') === 'iso8601') return 1;

  const [, primary = '', script, region] = baseTag.exec(tag) ?? [];
  if (region) return regionWeekday(region);

  const subdivision = overrideTerritory(keywords.get('sd') ?? '');
  if (subdivision) return regionWeekday(subdivision);

  const likely = language?.maximize?.().region?.toLowerCase();
  if (likely) return regionWeekday(likely);
  return likelyWeekday(primary, script);
}

interface WeekInfo {
  firstDay: number;
}

export function firstWeekday(language: string, override?: number, source = language): number {
  if (override !== undefined && Number.isInteger(override) && override >= 0 && override <= 6) {
    return override;
  }
  const locale:
    | (Intl.Locale & {
        getWeekInfo?: () => WeekInfo;
        weekInfo?: WeekInfo;
      })
    | undefined = typeof Intl.Locale === 'function' ? new Intl.Locale(language) : undefined;
  const first = (locale?.getWeekInfo?.() ?? locale?.weekInfo)?.firstDay;
  return first === undefined ? weekStartFromTag(source, locale) : first % 7;
}
