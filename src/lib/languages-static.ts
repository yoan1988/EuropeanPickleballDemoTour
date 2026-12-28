export interface StaticLanguage {
  code: string;
  name: string;
  native_name: string;
  locale: string;
  aliases: string[];
  countries: string[];
  is_default: boolean;
  is_active: boolean;
  sort_order: number;
}

export const STATIC_LANGUAGES: StaticLanguage[] = [
  {
    "code": "en",
    "name": "English",
    "native_name": "English",
    "locale": "en-GB",
    "aliases": [
      "en"
    ],
    "countries": [
      "GB",
      "IE",
      "MT"
    ],
    "is_default": true,
    "is_active": true,
    "sort_order": 1
  },
  {
    "code": "fr",
    "name": "French",
    "native_name": "Français",
    "locale": "fr-FR",
    "aliases": [
      "fr"
    ],
    "countries": [
      "FR",
      "BE",
      "CH",
      "LU"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 2
  },
  {
    "code": "es",
    "name": "Spanish",
    "native_name": "Español",
    "locale": "es-ES",
    "aliases": [
      "es"
    ],
    "countries": [
      "ES"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 3
  },
  {
    "code": "de",
    "name": "German",
    "native_name": "Deutsch",
    "locale": "de-DE",
    "aliases": [
      "de"
    ],
    "countries": [
      "DE",
      "AT",
      "CH",
      "LU"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 4
  },
  {
    "code": "nl",
    "name": "Dutch",
    "native_name": "Nederlands",
    "locale": "nl-NL",
    "aliases": [
      "nl"
    ],
    "countries": [
      "NL",
      "BE"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 5
  },
  {
    "code": "it",
    "name": "Italian",
    "native_name": "Italiano",
    "locale": "it-IT",
    "aliases": [
      "it"
    ],
    "countries": [
      "IT",
      "CH"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 6
  },
  {
    "code": "pt",
    "name": "Portuguese",
    "native_name": "Português",
    "locale": "pt-PT",
    "aliases": [
      "pt"
    ],
    "countries": [
      "PT"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 7
  },
  {
    "code": "sv",
    "name": "Swedish",
    "native_name": "Svenska",
    "locale": "sv-SE",
    "aliases": [
      "sv"
    ],
    "countries": [
      "SE"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 8
  },
  {
    "code": "da",
    "name": "Danish",
    "native_name": "Dansk",
    "locale": "da-DK",
    "aliases": [
      "da"
    ],
    "countries": [
      "DK"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 9
  },
  {
    "code": "nb",
    "name": "Norwegian",
    "native_name": "Norsk",
    "locale": "nb-NO",
    "aliases": [
      "nb",
      "no",
      "nn"
    ],
    "countries": [
      "NO"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 10
  },
  {
    "code": "fi",
    "name": "Finnish",
    "native_name": "Suomi",
    "locale": "fi-FI",
    "aliases": [
      "fi"
    ],
    "countries": [
      "FI"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 11
  },
  {
    "code": "pl",
    "name": "Polish",
    "native_name": "Polski",
    "locale": "pl-PL",
    "aliases": [
      "pl"
    ],
    "countries": [
      "PL"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 12
  },
  {
    "code": "cs",
    "name": "Czech",
    "native_name": "Čeština",
    "locale": "cs-CZ",
    "aliases": [
      "cs"
    ],
    "countries": [
      "CZ"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 13
  },
  {
    "code": "sk",
    "name": "Slovak",
    "native_name": "Slovenčina",
    "locale": "sk-SK",
    "aliases": [
      "sk"
    ],
    "countries": [
      "SK"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 14
  },
  {
    "code": "hu",
    "name": "Hungarian",
    "native_name": "Magyar",
    "locale": "hu-HU",
    "aliases": [
      "hu"
    ],
    "countries": [
      "HU"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 15
  },
  {
    "code": "hr",
    "name": "Croatian",
    "native_name": "Hrvatski",
    "locale": "hr-HR",
    "aliases": [
      "hr"
    ],
    "countries": [
      "HR"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 16
  },
  {
    "code": "sr",
    "name": "Serbian",
    "native_name": "Српски",
    "locale": "sr-RS",
    "aliases": [
      "sr"
    ],
    "countries": [
      "RS"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 17
  },
  {
    "code": "sl",
    "name": "Slovenian",
    "native_name": "Slovenščina",
    "locale": "sl-SI",
    "aliases": [
      "sl"
    ],
    "countries": [
      "SI"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 18
  },
  {
    "code": "el",
    "name": "Greek",
    "native_name": "Ελληνικά",
    "locale": "el-GR",
    "aliases": [
      "el"
    ],
    "countries": [
      "GR",
      "CY"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 19
  },
  {
    "code": "ro",
    "name": "Romanian",
    "native_name": "Română",
    "locale": "ro-RO",
    "aliases": [
      "ro"
    ],
    "countries": [
      "RO"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 20
  },
  {
    "code": "bg",
    "name": "Bulgarian",
    "native_name": "Български",
    "locale": "bg-BG",
    "aliases": [
      "bg"
    ],
    "countries": [
      "BG"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 21
  },
  {
    "code": "et",
    "name": "Estonian",
    "native_name": "Eesti",
    "locale": "et-EE",
    "aliases": [
      "et"
    ],
    "countries": [
      "EE"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 22
  },
  {
    "code": "lv",
    "name": "Latvian",
    "native_name": "Latviešu",
    "locale": "lv-LV",
    "aliases": [
      "lv"
    ],
    "countries": [
      "LV"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 23
  },
  {
    "code": "lt",
    "name": "Lithuanian",
    "native_name": "Lietuvių",
    "locale": "lt-LT",
    "aliases": [
      "lt"
    ],
    "countries": [
      "LT"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 24
  },
  {
    "code": "sq",
    "name": "Albanian",
    "native_name": "Shqip",
    "locale": "sq-AL",
    "aliases": [
      "sq"
    ],
    "countries": [
      "AL"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 25
  },
  {
    "code": "mk",
    "name": "Macedonian",
    "native_name": "Македонски",
    "locale": "mk-MK",
    "aliases": [
      "mk"
    ],
    "countries": [
      "MK"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 26
  },
  {
    "code": "bs",
    "name": "Bosnian",
    "native_name": "Bosanski",
    "locale": "bs-BA",
    "aliases": [
      "bs"
    ],
    "countries": [
      "BA"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 27
  },
  {
    "code": "cnr",
    "name": "Montenegrin",
    "native_name": "Crnogorski",
    "locale": "sr-Latn-ME",
    "aliases": [
      "cnr",
      "sr-ME"
    ],
    "countries": [
      "ME"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 28
  },
  {
    "code": "is",
    "name": "Icelandic",
    "native_name": "Íslenska",
    "locale": "is-IS",
    "aliases": [
      "is"
    ],
    "countries": [
      "IS"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 29
  },
  {
    "code": "ar",
    "name": "Arabic",
    "native_name": "العربية",
    "locale": "ar-SA",
    "aliases": [
      "ar",
      "ar-SA",
      "ar-EG"
    ],
    "countries": [
      "SA",
      "AE",
      "EG",
      "QA",
      "KW",
      "BH",
      "OM",
      "JO",
      "LB",
      "MA",
      "DZ",
      "TN",
      "IQ"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 30
  },
  {
    "code": "zh-CN",
    "name": "Chinese (Simplified)",
    "native_name": "简体中文",
    "locale": "zh-CN",
    "aliases": [
      "zh",
      "zh-CN",
      "zh-Hans"
    ],
    "countries": [
      "CN",
      "SG"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 31
  },
  {
    "code": "zh-TW",
    "name": "Chinese (Traditional)",
    "native_name": "繁體中文",
    "locale": "zh-TW",
    "aliases": [
      "zh-TW",
      "zh-Hant",
      "zh-HK"
    ],
    "countries": [
      "TW",
      "HK",
      "MO"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 32
  },
  {
    "code": "th",
    "name": "Thai",
    "native_name": "ไทย",
    "locale": "th-TH",
    "aliases": [
      "th"
    ],
    "countries": [
      "TH"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 33
  },
  {
    "code": "km",
    "name": "Khmer",
    "native_name": "ខ្មែរ",
    "locale": "km-KH",
    "aliases": [
      "km"
    ],
    "countries": [
      "KH"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 34
  },
  {
    "code": "lo",
    "name": "Lao",
    "native_name": "ລາວ",
    "locale": "lo-LA",
    "aliases": [
      "lo"
    ],
    "countries": [
      "LA"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 35
  },
  {
    "code": "hi",
    "name": "Hindi",
    "native_name": "हिन्दी",
    "locale": "hi-IN",
    "aliases": [
      "hi"
    ],
    "countries": [
      "IN"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 36
  },
  {
    "code": "bn",
    "name": "Bengali",
    "native_name": "বাংলা",
    "locale": "bn-BD",
    "aliases": [
      "bn"
    ],
    "countries": [
      "BD",
      "IN"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 37
  },
  {
    "code": "tl",
    "name": "Filipino (Tagalog)",
    "native_name": "Filipino",
    "locale": "fil-PH",
    "aliases": [
      "tl",
      "fil"
    ],
    "countries": [
      "PH"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 38
  },
  {
    "code": "id",
    "name": "Indonesian",
    "native_name": "Bahasa Indonesia",
    "locale": "id-ID",
    "aliases": [
      "id"
    ],
    "countries": [
      "ID"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 39
  },
  {
    "code": "ms",
    "name": "Malay",
    "native_name": "Bahasa Melayu",
    "locale": "ms-MY",
    "aliases": [
      "ms"
    ],
    "countries": [
      "MY",
      "BN"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 40
  },
  {
    "code": "ta",
    "name": "Tamil",
    "native_name": "தமிழ்",
    "locale": "ta-IN",
    "aliases": [
      "ta"
    ],
    "countries": [
      "IN",
      "LK",
      "SG"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 41
  },
  {
    "code": "ja",
    "name": "Japanese",
    "native_name": "日本語",
    "locale": "ja-JP",
    "aliases": [
      "ja"
    ],
    "countries": [
      "JP"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 42
  },
  {
    "code": "ko",
    "name": "Korean",
    "native_name": "한국어",
    "locale": "ko-KR",
    "aliases": [
      "ko"
    ],
    "countries": [
      "KR"
    ],
    "is_default": false,
    "is_active": true,
    "sort_order": 43
  }
];
